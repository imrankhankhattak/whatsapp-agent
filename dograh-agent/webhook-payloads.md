# Dograh Webhook Node Payloads

These are the payload configurations for the Dograh Webhook Nodes. Paste these into your Dograh workflow editor.

## Reservation Webhook Node

- **URL:** `https://your-server.com/webhook/reservation` (replace with your actual server URL)
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body:**
```json
{
  "customer_name": "{{gathered_context.customer_name}}",
  "phone_number": "{{gathered_context.phone_number}}",
  "party_size": "{{gathered_context.party_size}}",
  "reservation_date": "{{gathered_context.reservation_date}}",
  "reservation_time": "{{gathered_context.reservation_time}}"
}
```

## Dine-In Webhook Node

- **URL:** `https://your-server.com/webhook/dinein`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body:**
```json
{
  "customer_name": "{{gathered_context.customer_name}}",
  "phone_number": "{{gathered_context.phone_number}}",
  "party_size": "{{gathered_context.party_size}}",
  "order_items": "{{gathered_context.order_items}}",
  "special_instructions": "{{gathered_context.special_instructions}}"
}
```

## Takeaway Webhook Node

- **URL:** `https://your-server.com/webhook/takeaway`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Body:**
```json
{
  "customer_name": "{{gathered_context.customer_name}}",
  "phone_number": "{{gathered_context.phone_number}}",
  "order_items": "{{gathered_context.order_items}}",
  "pickup_time": "{{gathered_context.pickup_time}}",
  "special_instructions": "{{gathered_context.special_instructions}}"
}
```
