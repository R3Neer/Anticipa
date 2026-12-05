const accessKeyPrefix = 'anticipa_access_v2:';
const accessChallengePrefix = 'anticipa_challenge_v2:';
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

function generateAccessChallenge() {
  // Genera un número de 2 cifras (10 a 99) fácil de decir en voz alta
  const correct = Math.floor(10 + Math.random() * 90);
  const options = new Set([correct]);
  while (options.size < 3) {
    options.add(Math.floor(10 + Math.random() * 90));
  }
  const shuffled = Array.from(options).sort(() => Math.random() - 0.5);
  return { correct, options: shuffled };
}

function getParticipantChallenge(userId) {
  try {
    return JSON.parse(localStorage.getItem(accessChallengePrefix + userId));
  } catch {
    return null;
  }
}

function requestParticipantAccess(userId) {
  if (participantAccess(userId) !== 'approved') {
    localStorage.setItem(accessKeyPrefix + userId, 'pending');
    localStorage.setItem(
      accessChallengePrefix + userId,
      JSON.stringify(generateAccessChallenge()),
    );
    sessionStorage.setItem(waitingParticipantKey, userId);
  }
}

function waitingParticipant() {
  const userId = sessionStorage.getItem(waitingParticipantKey);
  return diUsers.find((user) => user.id === userId);
}

function verifyParticipantChallenge(userId, chosenNumber) {
  const challenge = getParticipantChallenge(userId);
  if (!challenge) return false;

  if (Number(chosenNumber) === challenge.correct) {
    localStorage.setItem(accessKeyPrefix + userId, 'approved');
    localStorage.removeItem(accessChallengePrefix + userId);
    return true;
  } else {
    // Si el mediador pulsa un número erróneo, se rechaza la petición por seguridad
    localStorage.removeItem(accessKeyPrefix + userId);
    localStorage.removeItem(accessChallengePrefix + userId);
    return false;
  }
}

function approveParticipant(userId) {
  if (participantAccess(userId) !== 'pending') return;
  localStorage.setItem(accessKeyPrefix + userId, 'approved');
  localStorage.removeItem(accessChallengePrefix + userId);
}

function saveLoginSession(session) {
  // Asegura que solo haya una sesión activa (evita sesiones cruzadas al cerrar)
  localStorage.setItem(sessionKey, JSON.stringify(session));
  sessionStorage.setItem(sessionKey, JSON.stringify(session));
  if (session.role === 'di') {
    sessionStorage.removeItem(waitingParticipantKey);
  }
}

function endLoginSession(session) {
  // Si quien cierra sesión es una persona con DI, borra también su aprobación
  // para que la próxima vez vuelva a pedir el número de verificación
  if (session?.role === 'di' && session?.userId) {
    localStorage.removeItem(accessKeyPrefix + session.userId);
    localStorage.removeItem(accessChallengePrefix + session.userId);
  }

  sessionStorage.setItem(sessionKey, 'null');
  localStorage.removeItem(sessionKey);
  sessionStorage.removeItem(waitingParticipantKey);
}