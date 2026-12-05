const vistaPersona = String.raw`
      <!-- VISTA PERSONA CON DI -->
      <section id="persona" aria-labelledby="person-title" hidden>
        <header class="screen-head" id="person-head">
          <h1 id="person-title" tabindex="-1">Hola, Carlos</h1>
        </header>

        <div class="workspace" id="event-workspace">
          <aside class="rail" aria-labelledby="events-heading">
            <h2 id="events-heading" tabindex="-1">Tus eventos</h2>

            <div class="event-filter" role="group" aria-label="Mostrar eventos">
              <button
                class="action"
                type="button"
                data-filter="pendientes"
                aria-pressed="true"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                  <polyline points="12 14 12 16 14 17"></polyline>
                </svg>
                <span>Próximos</span>
              </button>

              <button
                class="action"
                type="button"
                data-filter="pasados"
                aria-pressed="false"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
                <span>Hechos</span>
                <span
                  class="notif-badge"
                  id="diaries-pending-badge"
                  title="Diarios pendientes por rellenar"
                  >1</span
                >
              </button>
            </div>

            <ul class="collection" role="list" id="events"></ul>
          </aside>

          <section class="panel event-panel" aria-labelledby="event-title">
            <div class="event-top-bar">
              <h2 class="event-title" id="event-title"
                >Excursión al Museo del Prado</h2
              >
              <button class="action" id="overview" type="button"
                ><svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true">
                  <line x1="8" y1="6" x2="21" y2="6"></line>
                  <line x1="8" y1="12" x2="21" y2="12"></line>
                  <line x1="8" y1="18" x2="21" y2="18"></line>
                  <circle
                    cx="4"
                    cy="6"
                    r="1.5"
                    fill="currentColor"
                    stroke="none"
                  ></circle>
                  <circle
                    cx="4"
                    cy="12"
                    r="1.5"
                    fill="currentColor"
                    stroke="none"
                  ></circle>
                  <circle
                    cx="4"
                    cy="18"
                    r="1.5"
                    fill="currentColor"
                    stroke="none"
                  ></circle></svg
                ><span>Ver todo el plan</span></button
              >
            </div>

            <div
              class="guided-body"
              id="guided-body"
              tabindex="0"
              role="region"
              aria-label="Contenido de la actividad"
            >
              <!-- VISTA DE PASO ACTIVO -->
              <section id="step-view" aria-labelledby="step-heading">
                <div class="notice" id="change-banner" hidden>
                  <strong>Hay un cambio en tu plan</strong>
                  <p id="change-copy"></p>
                  <button class="action" id="ack-change" type="button"
                    ><svg
                      class="btn-svg"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <polyline points="20 6 9 17 4 12"></polyline></svg
                    ><span>Lo he entendido</span></button
                  >
                </div>

                <!-- Barra de progreso en arco con puntos centrados y pictograma en el centro -->
                <div class="timeline" id="timeline">
                  <div class="sky-arc">
                    <div class="arc-shape" aria-hidden="true"></div>
                    <div class="arc-fill" aria-hidden="true"></div>
                    <ol id="arc-stations" aria-hidden="true"></ol>
                    <span class="arc-marker" id="arc-marker" aria-hidden="true"
                      >☀</span
                    >
                  </div>
                  <!-- Imagen del paso centrada bajo el arco -->
                  <figure
                    class="arc-center-art"
                    id="step-art-box"
                    data-art="arasaac"
                    aria-hidden="true"
                  ></figure>
                </div>

                <!-- Título + Cuadro de información alargado y equilibrado -->
                <div class="activity">
                  <h3 id="step-heading">Nos encontramos en el centro</h3>
                  <dl class="facts">
                    <div
                      ><dt>Cuándo</dt
                      ><dd id="step-when"
                        >Viernes 4 de diciembre a las 09:00.</dd
                      ></div
                    >
                    <div
                      ><dt>Dónde</dt
                      ><dd id="step-where">En la entrada del centro.</dd></div
                    >
                    <div
                      ><dt>Con quién</dt
                      ><dd id="step-who">Con Laura y tu grupo.</dd></div
                    >
                  </dl>
                  <div class="actions step-support">
                    <button class="action" id="listen" type="button"
                      ><svg
                        class="btn-svg"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <polygon
                          points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"
                        ></polygon>
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg
                      ><span class="btn-label">Audio</span></button
                    >
                    <button class="action" id="help-open" type="button"
                      ><svg
                        class="btn-svg"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                        <line x1="12" y1="17" x2="12.01" y2="17"></line></svg
                      ><span>Ayuda</span></button
                    >
                  </div>
                  <p class="status" id="audio-status" role="status"></p>
                </div>
              </section>

              <!-- VISTA DE DIARIO / FEEDBACK CON CARAS SVG FIJAS Y ORDENADAS -->
              <section id="diary-view" aria-labelledby="diary-title" hidden>
                <h3 id="diary-title" tabindex="-1">¿Cómo te ha ido?</h3>

                <div id="diary-rating">
                  <div
                    class="diary-face-box"
                    id="diary-face-preview"
                    aria-hidden="true"
                  ></div>
                  <fieldset class="diary-field">
                    <legend
                      >Elige una cara de izquierda (peor) a derecha
                      (mejor)</legend
                    >
                    <div
                      class="diary-rating-bar"
                      id="diary-rating-options"
                    ></div>
                  </fieldset>
                </div>

                <fieldset class="diary-field" id="diary-feelings" hidden>
                  <legend>¿Cómo te has sentido? (Puedes elegir varias)</legend>
                  <div
                    class="diary-emotions-grid"
                    id="diary-emotions-options"
                  ></div>
                </fieldset>

                <div id="diary-notes" hidden>
                  <label for="diary-text"
                    >Tu diario personal (para ti y para tu mediador)</label
                  >
                  <textarea
                    id="diary-text"
                    rows="4"
                    placeholder="Escribe aquí lo que quieras recordar o contar..."
                  ></textarea>
                </div>

                <dl class="diary-summary" id="diary-summary" hidden>
                  <div><dt>Valoración</dt><dd id="summary-rating"></dd></div>
                  <div><dt>Emociones</dt><dd id="summary-feelings"></dd></div>
                  <div><dt>Nota</dt><dd id="summary-note"></dd></div>
                </dl>
                <p class="status" id="diary-status" role="status"></p>
              </section>
            </div>

            <footer class="main-actions" aria-label="Recorrido del evento">
              <button class="action" id="prev" type="button"
                ><svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true">
                  <line x1="19" y1="12" x2="5" y2="12"></line>
                  <polyline points="12 19 5 12 12 5"></polyline></svg
                ><span>Antes</span></button
              >
              <p id="progress-label"
                ><strong
                  >Paso <span id="step-number">1</span> /
                  <span id="step-total">5</span></strong
                ></p
              >
              <button class="action primary" id="next" type="button"
                ><span class="btn-label">Siguiente</span
                ><svg
                  class="btn-svg"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  style="margin-inline-end: 0; margin-inline-start: 0.4rem"
                >
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline></svg
              ></button>
            </footer>
          </section>
        </div>

        <template id="vista-ayuda"></template>
      </section>
`;
