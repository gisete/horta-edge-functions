# Horta Serverless Functions

> Supabase Edge Function that automatically creates Google Spreadsheet orders from database webhooks.

[![Supabase](https://img.shields.io/badge/Supabase-Edge_Functions-green?style=flat&logo=supabase)](https://supabase.com/)
[![Deno](https://img.shields.io/badge/Deno-Runtime-black?style=flat&logo=deno)](https://deno.land/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)

## Overview

This project contains a Supabase Edge Function that listens for new order insertions in the database and automatically generates formatted Google Spreadsheets for each order. The function copies a predefined template, populates it with order details, and stores it in Google Drive.

## Features

- **Automated Order Processing**: Triggered automatically when new orders are inserted
- **Google Sheets Integration**: Creates formatted spreadsheets from a template
- **Google Drive Storage**: Automatically saves generated orders to Drive
- **Portuguese Localization**: Date/time formatting configured for PT locale
- **Service Account Auth**: Secure authentication via Google service account

## Technology Stack

**Runtime & Framework**
- Deno (Edge Runtime)
- TypeScript
- Supabase Edge Functions

**APIs & Services**
- Google Sheets API v4
- Google Drive API v3
- Supabase Database (PostgreSQL)

## How It Works

1. **Webhook Trigger**: Database webhook fires on order insert
2. **Template Copy**: Function copies the Google Sheet template
3. **Data Population**: Order data (customer info, products, totals) is written to the sheet
4. **File Naming**: Sheet is named with customer name and order date
5. **Storage**: Final document is saved to Google Drive

## Setup & Deployment

### Prerequisites

- Supabase project with CLI installed
- Google Cloud project with Sheets & Drive APIs enabled
- Google Service Account with appropriate permissions
- Access to the Google Sheet template

### Local Development

1. **Clone and install:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env.local` and add your credentials:
   - Google service account email
   - Google private key (from service account JSON)
   - Google Sheet template ID
   - Supabase URL and service role key

3. **Link to Supabase project:**
   ```bash
   supabase link --project-ref your-project-ref
   ```

4. **Serve locally:**
   ```bash
   supabase functions serve create-google-spreadsheet
   ```

### Deploy to Production

```bash
supabase functions deploy create-google-spreadsheet
```

**Set environment secrets:**
```bash
supabase secrets set GOOGLE_SERVICE_ACCOUNT_EMAIL="your-email"
supabase secrets set GOOGLE_PRIVATE_KEY="your-key"
supabase secrets set GOOGLE_SHEET_TEMPLATE_ID="your-template-id"
supabase secrets set SUPABASE_URL="your-url"
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your-key"
```

## Database Webhook Configuration

Configure a database webhook in Supabase to trigger this function on order insertions:

- **Table**: `orders`
- **Events**: `INSERT`
- **Webhook URL**: Your deployed function URL

## Function Structure

```
supabase/
└── functions/
    └── create-google-spreadsheet/
        └── index.ts          # Main edge function
```
