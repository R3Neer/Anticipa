function updateBadge(badge, count) {
  badge.textContent = count;
  badge.hidden = count === 0;
}

function tutorPendingByParticipant() {
  const pending = new Map(
    diUsers.map((user) => [
      user.id,
      {
        name: user.name,
        alerts: 0,
        answers: 0,
        diaries: 0,
        access: Number(participantAccess(user.id) === 'pending'),
      },
    ]),
  );
  for (const [key, alert] of eventAlerts) {
    const work = pending.get(key.split(':', 1)[0]);
    if (work && !alert.resolved) work.alerts++;
  }
  for (const record of records.values()) {
    const work = pending.get(record.diId);
    if (work && !record.reviewed) work.answers++;
  }
  for (const [key, diary] of diaries) {
    const work = pending.get(key.split(':', 1)[0]);
    if (work && diary.pendingReview) work.diaries++;
  }
  return pending;
}

function updateParticipantFilterBadges() {
  const pending = {
    pendientes: {count: 0, kind: 'info'},
    pasados: {count: 0, kind: 'info'},
  };
  let pendingDiaries = 0;
  for (const event of activeDI.events) {
    const {count, kind} = pendingEventNotice(event);
    pending[event.kind].count += count;
    if (kind === 'warning') pending[event.kind].kind = kind;
    if (event.kind === 'pasados' && !diaries.has(eventKey(event))) pendingDiaries++;
  }
  for (const button of document.querySelectorAll('[data-filter]')) {
    const filter = button.dataset.filter;
    button.setAttribute('aria-pressed', String(filter === eventFilter));
    const {count, kind} = pending[filter];
    renderPendingBadge(button, filter === eventFilter ? 0 : count, undefined, kind);
  }
  updateBadge(byId('diaries-pending-badge'),
    eventFilter === 'pasados' || pending.pasados.count ? 0 : pendingDiaries);
}

function updateNotifications() {
  const userId = activeDI.id;
  const pending = tutorPendingByParticipant();
  let total = 0;
  let otherIncidents = 0;
  for (const option of byId('active-di-select').options) {
    const work = pending.get(option.value);
    if (!work) continue;
    const count = work.alerts + work.answers + work.diaries + work.access;
    const isOther = option.value !== userId;
    if (isOther) {
      total += count;
      otherIncidents += work.alerts;
    }
    option.textContent =
      isOther && count
        ? work.name +
          ' · ' +
          count +
          (count === 1 ? ' pendiente' : ' pendientes')
        : work.name;
  }

  const otherParticipants = byId('tutor-global-badge');
  updateBadge(otherParticipants, total);
  otherParticipants.dataset.kind = otherIncidents ? 'error' : 'warning';
  otherParticipants.setAttribute(
    'aria-label',
    total + ' pendientes de otras personas',
  );
  const selected = pending.get(userId);
  updateBadge(byId('badge-adjust'), selected.alerts);
  updateBadge(byId('badge-answers'), selected.answers);
  updateBadge(byId('badge-diaries'), selected.diaries);
  updateBadge(
    byId('badge-access'),
    [...pending.values()].reduce((count, work) => count + work.access, 0),
  );
}
