// Caixa de mensagens (emails). Texto entre **asteriscos** aparece destacado.
import { uid } from './utils.js';

export function inbox(state, title, body, kind = 'info', data = null, from = null) {
  const msg = {
    id: uid(), title, body, kind, data, from,
    year: state.world.year, week: state.world.week, read: false, resolved: kind === 'info',
  };
  state.inbox.unshift(msg);
  if (state.inbox.length > 80) state.inbox.length = 80;
  return msg;
}

export const blockingMessage = (state) => state.inbox.find((m) => !m.resolved && (m.kind === 'coach' || m.kind === 'event' || m.kind === 'court'));
