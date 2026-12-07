/* VISTA LIMPIA INDEPENDIENTE PARA AÑADIR USUARIO DI */
function openStandaloneAddDI() {
  modulePanelPointer.cancel();
  cancelWizardSlide(moduleContent);
  byId('tutor-di-selector').hidden = true;
  byId('tutor').querySelector('.workspace').hidden = true;

  let standSection = byId('standalone-add-di-view');
  if (!standSection) {
    standSection = document.createElement('section');
    standSection.id = 'standalone-add-di-view';
    standSection.className = 'panel standalone-add-di';
    byId('tutor').append(standSection);
  }
  standSection.hidden = false;

  // Estado inicial por defecto para los botones
  let selectedFormat = 'facil';
  let selectedSize = 'grande';

  standSection.innerHTML = `
    <div class="add-di-standalone">
      <div class="add-di-head">
        <h2 tabindex="-1">Crear cuenta nueva</h2>
        <button type="button" class="action" id="close-standalone-di">← Volver</button>
      </div>
      <p class="module-description">Escribe un nombre y elige cómo prefiere ver la información.</p>
      
      <form id="f-standalone-di" method="post" class="add-di-form">
        <div>
          <label for="s-di-name" class="add-di-label">Nombre</label>
          <input id="s-di-name" name="username" autocomplete="username" required placeholder="Ejemplo: Javier">
        </div>

        <div>
          <span id="s-fmt-label" class="add-di-label">¿Cómo prefiere las respuestas?</span>
          <div class="pill-toggle-group" role="group" aria-labelledby="s-fmt-label">
            <button type="button" class="action" data-s-fmt="facil" aria-pressed="true">Texto fácil</button>
            <button type="button" class="action" data-s-fmt="visual" aria-pressed="false">Pictogramas</button>
            <button type="button" class="action" data-s-fmt="audio" aria-pressed="false">Audio</button>
            <button type="button" class="action" data-s-fmt="image" aria-pressed="false">Imágenes</button>
          </div>
        </div>

        <div>
          <span id="s-size-label" class="add-di-label">Tamaño de la letra</span>
          <div class="pill-toggle-group" role="group" aria-labelledby="s-size-label">
            <button type="button" class="action" data-s-size="normal" aria-pressed="false">Normal</button>
            <button type="button" class="action" data-s-size="grande" aria-pressed="true">Grande</button>
            <button type="button" class="action" data-s-size="muy-grande" aria-pressed="false">Muy grande</button>
          </div>
        </div>

        <div class="actions actions-end add-di-actions">
          <button type="submit" class="action primary">Guardar cuenta</button>
        </div>
      </form>
      <p role="status" id="s-di-status" class="add-di-status"></p>
    </div>
  `;

  // Lógica de selección para botones de formato
  standSection.querySelectorAll('[data-s-fmt]').forEach((btn) => {
    btn.onclick = () => {
      selectedFormat = btn.dataset.sFmt;
      standSection.querySelectorAll('[data-s-fmt]').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
    };
  });

  // Lógica de selección para botones de tamaño
  standSection.querySelectorAll('[data-s-size]').forEach((btn) => {
    btn.onclick = () => {
      selectedSize = btn.dataset.sSize;
      standSection.querySelectorAll('[data-s-size]').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
    };
  });

  const exitStandalone = () => {
    standSection.hidden = true;
    byId('tutor').querySelector('.workspace').hidden = false;
    if (currentSession?.role === 'tutor')
      byId('tutor-di-selector').hidden = false;
    landModulePage(() => showModule('create'), '#d-title');
  };

  byId('close-standalone-di').onclick = exitStandalone;

  byId('f-standalone-di').onsubmit = (e) => {
    e.preventDefault();
    const status = byId('s-di-status');
    const newName = byId('s-di-name').value.trim();
    if (!newName) return;

    if (findParticipant(newName)) {
      status.textContent = 'Ese nombre ya existe. Escribe otro.';
      return;
    }

    const newUser = {
      id: 'di-' + crypto.randomUUID(),
      name: newName,
      tutorName: currentSession?.tutorName || 'Laura',
      profile: {
        format: selectedFormat,
        textSize: selectedSize,
        detail: 'simple',
        visual: 'si',
      },
      events: structuredClone(exampleParticipantEvents),
    };

    diUsers.push(newUser);
    savePrototypeState();
    switchActiveDI(newUser.id);
    status.textContent = `✓ Cuenta de ${newName} guardada.`;
    byId('s-di-name').value = '';
  };

  landPaper(standSection.querySelector('.add-di-standalone'));
  standSection.querySelector('h2').focus({preventScroll: true});
}

/* SECCIÓN INDEPENDIENTE Y ÚLTIMA DEL MENÚ: AJUSTAR PERFIL */
const profileSettings = {
  format: {
    label: 'Formato de la respuesta',
    options: {facil: 'Texto fácil', visual: 'Pictogramas', audio: 'Audio', image: 'Imágenes'},
    saved: 'Formato guardado.',
  },
  detail: {
    label: 'Cantidad de información',
    options: {simple: 'Corta y directa', amplio: 'Más explicada'},
    saved: 'Cantidad de información guardada.',
  },
  textSize: {
    label: 'Tamaño de la letra',
    options: {normal: 'Normal', grande: 'Grande', 'muy-grande': 'Muy grande'},
    saved: 'Tamaño de letra guardado.',
  },
  visual: {
    label: 'Dibujos en los pasos',
    options: {si: 'Con dibujos', no: 'Solo texto'},
    saved: 'Opción de dibujos guardada.',
  },
};

const profileExamples = [
  {
    id: 'arrival',
    topic: 'place',
    question: '¿Qué hago si llego antes que mi grupo?',
    brief: 'Espera a Laura en los bancos de la entrada de la biblioteca. Entraréis juntos.',
    detail: 'Los bancos están junto a la puerta principal. Si llueve, espera bajo el techo de la entrada.',
    photo: {src: 'img/fotos/biblioteca.svg', alt: 'la biblioteca'},
  },
  {
    id: 'reading',
    topic: 'what',
    question: '¿Qué hacemos en la sala de lectura?',
    brief: 'Laura leerá un cuento. Luego podrás elegir un libro para mirar.',
    detail: 'Nos sentaremos alrededor de la mesa grande. Si quieres que te ayuden a elegir, puedes pedirle ayuda a Laura.',
    photo: {src: 'img/fotos/sala.svg', alt: 'la sala de lectura'},
  },
];

function profileChoices(field) {
  const {label, options} = profileSettings[field];
  return `
    <div class="profile-setting">
      <strong id="profile-${field}-label">${label}</strong>
      <div class="pill-toggle-group" role="group" aria-labelledby="profile-${field}-label">
        ${Object.entries(options).map(([value, name]) => `
          <button type="button" class="action" data-profile-field="${field}" data-profile-value="${value}"
            aria-pressed="${activeDI.profile[field] === value}">${name}</button>
        `).join('')}
      </div>
    </div>
  `;
}

function renderProfileSettings() {
  moduleContent.innerHTML = `
    <div class="profile-layout">
      <div class="profile-controls">
        <section class="record profile-group" aria-labelledby="profile-answers-heading">
          <h3 id="profile-answers-heading">Cómo recibe las respuestas</h3>
          ${profileChoices('format')}
          ${profileChoices('detail')}
        </section>

        <section class="record profile-group" aria-labelledby="profile-steps-heading">
          <h3 id="profile-steps-heading">Cómo ve los pasos</h3>
          ${profileChoices('textSize')}
          ${profileChoices('visual')}
        </section>

        <p class="profile-save-status" id="profile-save-status" role="status">Los cambios se guardan automáticamente.</p>
      </div>

      <section class="panel profile-preview" aria-labelledby="profile-preview-heading">
        <div class="profile-preview-content">
          <h3 id="profile-preview-heading">Vista previa</h3>
          <div class="profile-sample" id="profile-sample">
            <article class="activity profile-step" aria-labelledby="profile-example-step">
              <div class="profile-step-heading">
                <div id="profile-step-picto"></div>
                <h4 id="profile-example-step">Llegamos a la biblioteca</h4>
              </div>
              <dl class="facts">
                <div><dt>Cuándo</dt><dd>El jueves a las <strong>10:00</strong>, después del desayuno.</dd></div>
                <div><dt>Dónde</dt><dd>En la entrada de la biblioteca, al lado de los bancos.</dd></div>
                <div><dt>Con quién</dt><dd>Con Laura y tu grupo de clase.</dd></div>
              </dl>
            </article>
            ${profileExamples.map(({id, question}) => `
              <article class="profile-answer" aria-labelledby="profile-question-${id}">
                <h4 id="profile-question-${id}">${question}</h4>
                <div id="profile-answer-${id}"></div>
                <button type="button" class="action" id="profile-audio-${id}"
                  aria-labelledby="profile-audio-${id} profile-question-${id}" hidden>Audio</button>
                <p class="status" id="profile-audio-status-${id}" role="status"></p>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    </div>
  `;

  byId('profile-step-picto').append(slot('biblioteca'));
  renderProfilePreview();

  moduleContent.querySelector('.profile-controls').onclick = (event) => {
    const button = event.target.closest('button[data-profile-field]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const {profileField: field, profileValue: value} = button.dataset;
    activeDI.profile[field] = value;
    savePrototypeState();
    button.parentElement.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    renderProfilePreview();
    landPaper(byId('profile-sample'), {shadow: false});
    byId('profile-save-status').textContent = profileSettings[field].saved;
  };
}

function renderProfilePreview() {
  stopSpeech();
  const {format, detail, textSize, visual} = activeDI.profile;
  const sample = byId('profile-sample');
  sample.style.fontSize = participantTextSize(textSize);
  byId('profile-step-picto').hidden = visual === 'no';

  for (const example of profileExamples) {
    const {id, topic, brief, photo} = example;
    const answer = detail === 'amplio' ? brief + ' ' + example.detail : brief;
    const adapted = adaptedAnswer(format, {id: topic, answer}, photo);
    byId('profile-answer-' + id).replaceChildren(adapted || answer);

    const audio = byId('profile-audio-' + id);
    audio.hidden = format !== 'audio';
    audio.onclick = () => speak(answer, audio, byId('profile-audio-status-' + id));
  }
}
