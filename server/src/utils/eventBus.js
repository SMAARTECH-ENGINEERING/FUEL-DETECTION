const EventEmitter = require('events');

/**
 * Internal pub/sub bus decoupling data-writing services from anything that
 * reacts to that data (Socket.IO push, future alerting, etc.). A service
 * that emits here has no idea whether anything is listening — it just
 * describes "this happened."
 */
class AppEventBus extends EventEmitter {
  /**
   * Like emit(), but awaits every listener before resolving — for events
   * where losing a listener's work to a process crash mid-emit would be a
   * real problem (e.g. fuel-drop detection feeding theft alerting), as
   * opposed to plain emit() for fire-and-forget concerns (e.g. live GPS push).
   */
  async emitAsync(eventName, payload) {
    const listeners = this.listeners(eventName);
    await Promise.all(listeners.map((listener) => Promise.resolve(listener(payload))));
  }
}

module.exports = new AppEventBus();
