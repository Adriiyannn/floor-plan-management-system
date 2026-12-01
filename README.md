# Floor Plan Management System

A responsive Next.js application for managing building projects, floors, rooms, furniture, equipment, and simplified 2D floor-plan layouts.

## Project overview

The frontend uses Next.js App Router, React, TypeScript, Tailwind CSS, and Lucide icons. It sends every database operation to one n8n webhook. n8n validates and routes the request, uses Supabase nodes to access Supabase Cloud, and returns a JSON response.

```text
Next.js -> n8n webhook -> n8n Supabase node -> Supabase Cloud
                         <- JSON response <-
```

Docker is not required. This project does not install or use the Supabase JavaScript client in Next.js.

## Features

- Dashboard statistics, recent projects, status overview, and quick actions
- CRUD for projects, floors, rooms, furniture, and equipment
- Search and filtering on every inventory page
- Project, floor, room, furniture, and equipment detail views
- Interactive simplified floor-plan viewer with move, resize, auto-arrange, reset, and save
- Loading, empty, validation, error, confirmation, and toast states
- Responsive desktop, tablet, and mobile navigation

## Technology

- Next.js 16 / React 19 / TypeScript
- Tailwind CSS
- Lucide React
- n8n webhooks
- Supabase Cloud PostgreSQL

## Database setup

Open the Supabase project SQL Editor and run:

1. `supabase/schema.sql`
2. `supabase/seed-sample-data.sql`

The schema creates five related tables:

- `projects`
- `floors`
- `rooms`
- `furniture`
- `equipment`

Projects contain floors. Floors contain rooms. Rooms contain furniture and equipment. Deleting a parent cascades to its related child records.

The room table additionally stores `layout_x`, `layout_y`, `layout_width`, and `layout_height` for the floor-plan editor.

## n8n setup

Install n8n locally without Docker. For example:

```bash
npm install -g n8n
n8n start
```

Open `http://localhost:5678`, create a Supabase credential, and add it to the Supabase nodes:

- Supabase host/project URL
- Supabase service-role key

Keep all credentials inside n8n. Do not place them in Next.js or `.env.local`.

## Import the workflow

Import `n8n/floor-plan-management-api.json` from the n8n editor:

1. Select **Import from File**
2. Choose `n8n/floor-plan-management-api.json`
3. Open every Supabase node and select the Supabase credential
4. Set the workflow name to `Floor Plan Management API`
5. Ensure the Webhook path is `floor-plan-api`
6. Execute **Listen for Test Event** or activate the workflow

Draft/test endpoint:

```text
http://localhost:5678/webhook-test/floor-plan-api
```

Active endpoint:

```text
http://localhost:5678/webhook/floor-plan-api
```

The workflow exposes one POST endpoint and routes by the JSON `table` and `action` fields.

## Next.js setup

Requirements:

- Node.js
- npm

Install and run:

```bash
cd floor-plan-management
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Set `.env.local` to the active or test webhook URL:

```dotenv
NEXT_PUBLIC_N8N_WEBHOOK_URL=http://localhost:5678/webhook/floor-plan-api
```

Restart Next.js after changing this value.

## CRUD API

Send all requests to the unified webhook with `POST` and `Content-Type: application/json`.

```json
{
  "table": "projects",
  "action": "create",
  "data": {
    "project_name": "My House",
    "building_name": "Modern Residence",
    "location": "Iligan City",
    "description": "Two-story residential building",
    "status": "Planning"
  }
}
```

Supported values:

- Tables: `projects`, `floors`, `rooms`, `furniture`, `equipment`
- Actions: `create`, `read`, `update`, `delete`

Update and delete requests include a record UUID:

```json
{
  "table": "rooms",
  "action": "update",
  "id": "33333333-3333-4333-8333-333333333312",
  "data": {
    "room_name": "Living and Dining"
  }
}
```

Delete:

```json
{
  "table": "equipment",
  "action": "delete",
  "id": "55555555-5555-4555-8555-555555555501"
}
```

Success response:

```json
{
  "success": true,
  "message": "Record created.",
  "data": []
}
```

Error response:

```json
{
  "success": false,
  "message": "Validation error",
  "error": "Validation error",
  "data": []
}
```

## Verification

Build the application:

```bash
npm run lint
npm run build
```

Then verify each table with create, read, update, and delete requests through n8n. Use the n8n execution log to inspect payloads and response status codes.

## Troubleshooting

- **Webhook unreachable:** Start n8n and verify the listening or active workflow endpoint.
- **CORS or fetch failure:** Confirm the `.env.local` URL matches the n8n endpoint and restart Next.js.
- **Supabase credential error:** Recreate the n8n Supabase credential with the project URL and service-role key.
- **Unknown column:** Run `supabase/schema.sql` to ensure layout columns exist.
- **Foreign-key error:** Create the parent project/floor/room before creating its child record.
- **Delete unexpectedly removes children:** Cascading foreign keys are intentional for the related hierarchy.
- **No rows in dashboard:** Run the sample data script and confirm the n8n read operations return rows.

## Deployment

Deploy Next.js to a platform such as Vercel and set `NEXT_PUBLIC_N8N_WEBHOOK_URL` to the public HTTPS URL of the activated n8n workflow. Host n8n locally only for local development or use a cloud-hosted n8n instance for production. Keep the Supabase service-role credential in n8n only.
