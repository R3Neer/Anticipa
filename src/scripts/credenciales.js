const participantSessionVersion = 1;
const demoPasswords = new Map([
  ['carlos', 'plan-carlos'],
  ['maria', 'plan-maria'],
]);

function participantNameKey(name) {
  return (
    normalizeSearchText(name) || name.trim().normalize('NFC').toLowerCase()
  );
}

function findParticipant(name) {
  const key = participantNameKey(name);
  return diUsers.find((user) => participantNameKey(user.name) === key);
}

async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: new Uint8Array(salt),
      iterations: 600_000,
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits));
}

async function createParticipantCredential(password) {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
  return {salt, digest: await derivePassword(password, salt)};
}

async function checkParticipantPassword(user, password) {
  if (!user.credential) return demoPasswords.get(user.id) === password;
  const {salt, digest} = user.credential;
  const entered = await derivePassword(password, salt);
  return (
    entered.length === digest.length &&
    entered.reduce(
      (difference, byte, index) => difference | (byte ^ digest[index]),
      0,
    ) === 0
  );
}

function setPasswordVisible(input, button, visible) {
  input.type = visible ? 'text' : 'password';
  button.textContent = visible ? 'Ocultar contraseña' : 'Mostrar contraseña';
}
