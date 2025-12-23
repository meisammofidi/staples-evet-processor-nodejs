const EventProcessor = require('./EventProcessor');
const processor = new EventProcessor();

const now = Date.now();

processor.addEvent({ userId: 'u1', eventType: 'login', timestamp: Date.now() });
processor.addEvent({ userId: 'u2', eventType: 'purchase', timestamp: Date.now(), data: { amount: 29.99, productId: 'widget-1' } });
processor.addEvent({ userId: 'u2', eventType: 'view', timestamp: Date.now(), data: { productId: 'widget-3' } });
processor.addEvent({ userId: 'u3', eventType: 'view', timestamp: Date.now(), data: { productId: 'widget-3' } });
processor.addEvent({ userId: 'u3', eventType: 'purchase', timestamp: Date.now(), data: { amount: 9.99, productId: 'widget-2' } });

console.log('Active users:', processor.getActiveUsers()); 
console.log('Purchases:', processor.getEventCount('purchase')); 
console.log('Revenue:', processor.getTotalRevenue()); 