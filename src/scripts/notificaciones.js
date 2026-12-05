function updateBadge(badge, count) {
  badge.textContent = count;
  badge.hidden = count === 0;
}

function updateNotifications() {
  const userId = activeDI.id;
  const eventKeyPrefix = userId + ':';

  const pendingDiaries = activeDI.events.filter(
    (event) =>
      event.kind === 'pasados' && !diaries.has(eventKeyPrefix + event.id),
  ).length;

  const pendingAlerts = [...eventAlerts].filter(
    ([key, alert]) => key.startsWith(eventKeyPrefix) && !alert.resolved,
  ).length;

  const pendingAnswers = [...records.values()].filter(
    (record) => record.diId === userId && !record.reviewed,
  ).length;

  updateBadge(byId('diaries-pending-badge'), pendingDiaries);

  const tutorBadges = [
    ['badge-adjust', pendingAlerts],
    ['badge-answers', pendingAnswers],
    ['tutor-global-badge', pendingAlerts + pendingAnswers],
  ];
  for (const [id, count] of tutorBadges) {
    const badge = byId(id);
    if (badge) updateBadge(badge, count);
  }
}
