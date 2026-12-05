const vistaMediador = String.raw`
      <!-- ================= VISTA DEL MEDIADOR / TUTOR ================= -->
      <section id="tutor" aria-labelledby="tutor-title" hidden>
        <header class="screen-head">
          <h1 id="tutor-title" tabindex="-1">Espacio de Laura</h1>
        </header>

        <div class="workspace">
          <aside class="rail" aria-labelledby="phases-heading">
            <h2 id="phases-heading">Menú del mediador</h2>
            <ul class="module-list" aria-label="Secciones del tutor">
              <li
                ><button
                  class="action"
                  type="button"
                  data-module="create"
                  aria-pressed="true"
                  ><span class="mod-label">Nuevo Evento</span></button
                ></li
              >
              <li>
                <button class="action" type="button" data-module="adjust">
                  <span class="mod-label">Ajustar evento</span>
                  <span
                    class="notif-badge"
                    id="badge-adjust"
                    title="Incidencias detectadas en eventos activos"
                    >1</span
                  >
                </button>
              </li>
              <li>
                <button class="action" type="button" data-module="answers">
                  <span class="mod-label">Respuestas</span>
                  <span
                    class="notif-badge"
                    id="badge-answers"
                    title="Consultas pendientes de revisión"
                    >1</span
                  >
                </button>
              </li>
              <li
                ><button class="action" type="button" data-module="experience"
                  ><span class="mod-label">Diarios</span></button
                ></li
              >
              <li
                ><button class="action" type="button" data-module="profile"
                  ><span class="mod-label">Ajustar perfil</span></button
                ></li
              >
            </ul>
          </aside>

          <!-- PANEL DINÁMICO UNIFICADO DEL MEDIADOR -->
          <section
            class="panel"
            id="module-panel"
            aria-labelledby="module-title"
          >
            <h2 id="module-title" tabindex="-1">Nuevo Evento</h2>
            <div id="module-content"></div>
            <p role="status" id="module-status"></p>
          </section>
        </div>
      </section>
`;
