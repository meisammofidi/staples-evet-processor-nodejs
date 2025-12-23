# EventProcessor (Node.js)

## Overview
`EventProcessor` is a lightweight in-memory event analytics utility built in Node.js. It ingests user events and provides real-time statistics over a sliding time window (default: last 5 minutes).

Expired events are automatically removed, and statistics update incrementally as events are added and expired.

## Features
- Add events in real time via `addEvent()`
- Sliding time window (default: last 5 minutes)
- Efficient cleanup of expired events
- Real-time statistics:
  - Active users (unique users in window)
  - Event count by type
  - Total purchase revenue
  - Most viewed product

## Event Format
```js
{
  userId: string,
  eventType: 'login' | 'purchase' | 'view' | 'logout',
  timestamp: number, 
  data?: { amount?: number, productId?: string }
}

const EventProcessor = require('./EventProcessor');

const processor = new EventProcessor();

processor.addEvent({
  userId: 'user1',
  eventType: 'login',
  timestamp: Date.now()
});

processor.addEvent({
  userId: 'user2',
  eventType: 'purchase',
  timestamp: Date.now(),
  data: { amount: 29.99, productId: 'widget-1' }
});

console.log('Active users:', processor.getActiveUsers());
console.log('Purchases:', processor.getEventCount('purchase'));
console.log('Revenue:', processor.getTotalRevenue());
console.log('Top product:', processor.getTopProduct());

```

## How to Run
```js
npm start
