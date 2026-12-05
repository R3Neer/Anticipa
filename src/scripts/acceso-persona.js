const accessKeyPrefix = 'anticipa_access_v2:';
const sessionKey = 'anticipa_session_v2';
const waitingParticipantKey = 'anticipa_waiting_participant';

function participantNameKey(name) {
  return (
    normalizeSearchText(name) || name.trim().normalize('NFC').toLowerCase()
  );
}

function findParticipant(name) {
  const key = participantNameKey(name);
  return diUsers.find((user) => participantNameKey(user.name) === key);
}

function participantAccess(userId) {
  return localStorage.getItem(accessKeyPrefix + userId);
}

function requestParticipantAccess(userId) {
  if (participantAccess(userId) !== 'approved') {
    localStorage.setItem(accessKeyPrefix + userId, 'pending');
    sessionStorage.setItem(waitingParticipantKey, userId);
  }
}

function waitingParticipant() {
  const userId = sessionStorage.getItem(waitingParticipantKey);
  return diUsers.find((user) => user.id === userId);
}

function approveParticipant(userId) {
  if (participantAccess(userId) !== 'pending') return;
  localStorage.setItem(accessKeyPrefix + userId, 'approved');
}

function saveLoginSession(session) {
  if (session.role === 'tutor') {
    sessionStorage.setItem(sessionKey, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(sessionKey);
    localStorage.setItem(sessionKey, JSON.stringify(session));
    sessionStorage.removeItem(waitingParticipantKey);
  }
}

function endLoginSession(session) {
  // Respeta el cierre explícito en esta pestaña aunque otra conserve una sesión.
  sessionStorage.setItem(sessionKey, 'null');
  if (session?.role === 'di') {
    localStorage.removeItem(sessionKey);
  }
}
