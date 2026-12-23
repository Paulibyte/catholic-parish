'use client';
import { Component } from 'react';
// A problem in the phone-only features (alarms, app notifications) must never take the page down.
export default class SafeNative extends Component {
  constructor(p) { super(p); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) {
    try { navigator.sendBeacon?.('/api/log', new Blob([JSON.stringify({ message: `native: ${error?.message}`, stack: error?.stack, url: location.pathname })], { type: 'application/json' })); } catch {}
  }
  render() { return this.state.failed ? null : this.props.children; }
}
