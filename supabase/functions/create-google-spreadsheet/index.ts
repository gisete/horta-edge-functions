import { sheets } from "npm:@googleapis/sheets"
import { drive } from "npm:@googleapis/drive"
import { JWT } from "npm:google-auth-library"
import { createClient } from "jsr:@supabase/supabase-js@2"

interface OrderTable {
  order_id: number
  name: string
  phone: string
  comment: string
  order_date: string
  products: [
    {
      name: string
      price: number
      quantity: number
      unit: string
      subTotal: number
    },
  ]
}

interface WebhookPayload {
  type: "INSERT" | "UPDATE" | "DELETE"
  table: string
  record: OrderTable
  schema: "public"
  old_record: null
}

const SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/drive",
]

const TEMPLATE_ID = Deno.env.get("GOOGLE_SHEET_TEMPLATE_ID")!

const jwt = new JWT({
  email: Deno.env.get("GOOGLE_SERVICE_ACCOUNT_EMAIL")!,
  key: Deno.env.get("GOOGLE_PRIVATE_KEY")!,
  scopes: SCOPES,
})

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)

function formatName(name) {
  const splitName = name.split(" ")
  for (var i = 0; i < splitName.length; i++) {
    splitName[i] = splitName[i].charAt(0).toUpperCase() + splitName[i].substring(1)
  }
  return splitName.join(" ")
}
function createFileName(customerName, orderDate) {
  const customDate = new Date(orderDate).toLocaleString("pt", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
    timeZone: "Europe/Lisbon",
  })

  return `${formatName(customerName)}-${customDate}`
}

Deno.serve(async (req) => {
  const payload: WebhookPayload = await req.json()

  const { name, phone, comment, products, order_date } = payload.record
  const orderData = {
    name,
    phone,
    comment,
    products,
    order_date,
  }

  const driveservice = drive({ version: "v3", auth: jwt })
  const fileName = createFileName(name, order_date)

  // ***************
  // copy file from template
  // ***************
  try {
    const newSheetFile = await driveservice.files.copy({
      fileId: TEMPLATE_ID,
    })

    // ***************
    // update file name to order name
    // ***************
    try {
      await driveservice.files.update({
        fileId: newSheetFile.data.id,
        resource: { name: fileName },
      })

      await updateOrderSheet(newSheetFile.data.id, orderData)
      return new Response(JSON.stringify(newSheetFile.data.id), { headers: { "Content-Type": "application/json" } })
    } catch (err) {
      console.log(err)
    }

    return newSheetFile.data.id
  } catch (err) {
    console.log(err)
  }
})

async function updateOrderSheet(spreadsheetId, orderData) {
  const googlesheets = sheets({ version: "v4", auth: jwt })

  //14 is the row number where the data will start
  const productsData = orderData.products.map((product, index) => {
    const startingRangeNumber = 14 + index
    const subTotal = !product.subTotal ? "" : product.subTotal

    const formattedQuantity =
      product.unit === "un" || product.unit === "unidade"
        ? Math.round(product.quantity).toString()
        : product.quantity.toLocaleString("pt-PT")

    return {
      range: `Sheet1!B${startingRangeNumber}:F${startingRangeNumber}`,
      values: [[product.name, formattedQuantity, product.unit, product.price, subTotal]],
    }
  })

  const orderDateTime = new Date(orderData.order_date)
    .toLocaleString("pt-PT", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Lisbon",
    })
    .replace(",", "")

  const contatcData = [
    {
      range: "Sheet1!B11",
      values: [[`NOME: ${orderData.name}`]],
    },
    {
      range: "Sheet1!B10",
      values: [[orderDateTime]],
    },
    {
      range: "Sheet1!D11",
      values: [[`Nº TELEFONE: ${orderData.phone}`]],
    },
    {
      range: "Sheet1!D12",
      values: [[`Comentário: ${orderData.comment}`]],
    },
  ]

  const data = [...contatcData, ...productsData]
  // Additional ranges to update ...
  const resource = {
    data,
    valueInputOption: "USER_ENTERED",
  }

  try {
    await googlesheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      resource,
    })
  } catch (err) {
    console.log(err)
  }
}
