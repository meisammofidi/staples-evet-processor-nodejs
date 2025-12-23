
class EventProcessor {
  constructor(windowSizeMs = 5 * 60 * 1000) {
    this.windowSizeMs = windowSizeMs;

    // Queue storage + moving head index
    this.events = [];
    this.startIdx = 0;

    // Stats tracking
    this.userEventCounts = new Map();     // userId -> number of events in window
    this.eventTypeCounts = new Map();     // eventType -> count
    this.totalRevenue = 0;                // sum of purchase amounts in window
    this.productViewCounts = new Map();   // productId -> view count in window

    // Cached "top viewed product"
    this.topProductId = null;
    this.topProductViews = 0;
  }

  addEvent(event) {
    console.log({ ...event });

    const now = Date.now();
    const cutoff = now - this.windowSizeMs;

    // Basic guard: must have timestamp number
    if (!event || typeof event.timestamp !== "number") {
      this._cleanup(now);
      return;
    }

    // Ignore events already outside the window at insertion time
    if (event.timestamp < cutoff) {
      this._cleanup(now);
      return;
    }

    // Add to queue + apply stats
    this.events.push(event);
    this._applyEvent(event);

    this._cleanup(now);
  }

  getActiveUsers() {
    // Count of unique users with >=1 event in window
    // but assignment says "unique users in the time window".
    this._cleanup(Date.now());
    return this.userEventCounts.size;
  }

  getEventCount(eventType) {
    this._cleanup(Date.now());
    return this.eventTypeCounts.get(eventType) ?? 0;
  }

  getTotalRevenue() {
    this._cleanup(Date.now());
    return this.totalRevenue;
  }

  getTopProduct() {
    this._cleanup(Date.now());
    return this.topProductId;
  }

  // -------------------------
  // Internal: apply/unapply
  // -------------------------

  _applyEvent(event) {
    // user counts
    if (typeof event.userId === "string") {
      const prev = this.userEventCounts.get(event.userId) ?? 0;
      this.userEventCounts.set(event.userId, prev + 1);
    }

    // event type counts
    if (typeof event.eventType === "string") {
      const prev = this.eventTypeCounts.get(event.eventType) ?? 0;
      this.eventTypeCounts.set(event.eventType, prev + 1);
    }

    // revenue (only purchase with numeric amount)
    if (event.eventType === "purchase") {
      const amount = event?.data?.amount;
      if (typeof amount === "number" && Number.isFinite(amount)) {
        this.totalRevenue += amount;
      }
    }

    // top product (most viewed)
    if (event.eventType === "view") {
      const productId = event?.data?.productId;
      if (typeof productId === "string" && productId.length > 0) {
        const prev = this.productViewCounts.get(productId) ?? 0;
        const next = prev + 1;
        this.productViewCounts.set(productId, next);

        // Update cached top if this product takes the lead
        if (next > this.topProductViews) {
          this.topProductViews = next;
          this.topProductId = productId;
        }
      }
    }
  }

  _unapplyEvent(event) {
    // user counts
    if (typeof event.userId === "string") {
      const prev = this.userEventCounts.get(event.userId) ?? 0;
      const next = prev - 1;
      if (next <= 0) this.userEventCounts.delete(event.userId);
      else this.userEventCounts.set(event.userId, next);
    }

    // event type counts
    if (typeof event.eventType === "string") {
      const prev = this.eventTypeCounts.get(event.eventType) ?? 0;
      const next = prev - 1;
      if (next <= 0) this.eventTypeCounts.delete(event.eventType);
      else this.eventTypeCounts.set(event.eventType, next);
    }

    // revenue
    if (event.eventType === "purchase") {
      const amount = event?.data?.amount;
      if (typeof amount === "number" && Number.isFinite(amount)) {
        this.totalRevenue -= amount;
      }
    }

    // views + top product cache maintenance
    if (event.eventType === "view") {
      const productId = event?.data?.productId;
      if (typeof productId === "string" && productId.length > 0) {
        const prev = this.productViewCounts.get(productId) ?? 0;
        const next = prev - 1;

        if (next <= 0) this.productViewCounts.delete(productId);
        else this.productViewCounts.set(productId, next);

        // If we just decremented the current top product,
        // the cached top might no longer be correct.
        if (productId === this.topProductId) {
          // If still equals top, update views; otherwise recompute
          if (next === this.topProductViews - 1) {
            // topProductViews should also decrement
            this.topProductViews = Math.max(0, next);
          }
          // Recompute if it might no longer be the top
          this._recomputeTopProduct();
        }
      }
    }
  }

  _recomputeTopProduct() {
    let bestId = null;
    let bestCount = 0;

    for (const [pid, count] of this.productViewCounts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        bestId = pid;
      }
    }

    this.topProductId = bestId;
    this.topProductViews = bestCount;
  }

  // -------------------------
  // Cleanup
  // -------------------------

  _cleanup(now = Date.now()) {
    const cutoff = now - this.windowSizeMs;

    // Expire from the head
    while (this.startIdx < this.events.length) {
      const e = this.events[this.startIdx];
      if (!e || typeof e.timestamp !== "number" || e.timestamp >= cutoff) break;

      // This event is expiring -> unapply its impact
      this._unapplyEvent(e);
      this.startIdx++;
    }

    // Compact when dead prefix is large
    if (this.startIdx > 0 && this.startIdx >= Math.floor(this.events.length / 2)) {
      this.events = this.events.slice(this.startIdx);
      this.startIdx = 0;
    }
  }

  // Helpful during dev/testing
  _getActiveEventCount() {
    return this.events.length - this.startIdx;
  }
}

module.exports = EventProcessor;
