const vistaAyuda = String.raw`
        <!-- PANTALLA DE AYUDA -->
        <section
          class="panel help-screen"
          id="help-screen"
          aria-labelledby="help-title"
          hidden
        >
          <header class="help-head">
            <h1 id="help-title" tabindex="-1">Ayuda sobre Paso 1</h1>
            <div class="actions">
              <button class="action" type="button" id="help-list"
                ><svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2"></rect>
                  <line x1="8" y1="10" x2="16" y2="10"></line>
                  <line x1="8" y1="14" x2="16" y2="14"></line></svg
                ><span>Tus eventos</span></button
              >
              <button class="action" type="button" id="help-back"
                ><svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true">
                  <line x1="19" y1="12" x2="5" y2="12"></line>
                  <polyline points="12 19 5 12 12 5"></polyline></svg
                ><span>Volver</span></button
              >
            </div>
          </header>

          <div
            class="help-workspace"
            id="help-workspace"
            tabindex="0"
            role="region"
            aria-label="Temas y respuesta"
          >
            <section
              class="help-questions"
              aria-labelledby="help-questions-title"
            >
              <h2 id="help-questions-title">Elige una pregunta</h2>
              <ul class="topic-grid" id="help-topics" role="list"></ul>
              <div class="actions help-actions">
                <button
                  class="action"
                  type="button"
                  id="other-topic"
                  aria-expanded="false"
                  aria-controls="ask-form"
                  ><svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                    ></path>
                    <line x1="12" y1="8" x2="12" y2="14"></line>
                    <line x1="9" y1="11" x2="15" y2="11"></line></svg
                  ><span>Otro tema</span></button
                >
              </div>
              <form class="ask-form" id="ask-form" hidden>
                <label for="free-question"
                  >Escribe tu pregunta como último recurso</label
                >
                <textarea
                  id="free-question"
                  rows="2"
                  required
                  placeholder="Ej.: ¿Dónde nos sentamos en el autobús?"
                ></textarea>
                <button class="action primary" type="submit"
                  >Consultar pregunta</button
                >
              </form>
            </section>

            <section
              class="help-response"
              id="help-response"
              aria-labelledby="answer-heading"
              hidden
            >
              <h2 id="answer-heading" tabindex="-1"></h2>
              <p class="answer" id="answer-content"></p>
              <div id="adapted" aria-live="polite"></div>

              <div class="actions" style="margin-top: 0.75rem">
                <button class="action" id="answer-text" type="button"
                  ><svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                    ></path>
                    <line x1="8" y1="13" x2="16" y2="13"></line>
                    <line x1="8" y1="17" x2="13" y2="17"></line></svg
                  ><span>Texto</span></button
                >
                <button class="action" id="answer-audio" type="button"
                  ><svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true">
                    <polygon
                      points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"
                    ></polygon>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg
                  ><span class="btn-label">Audio</span></button
                >
              </div>
              <p class="status" id="answer-status" role="status"></p>

              <div class="adapt">
                <h3>Cambiar formato</h3>
                <div
                  class="actions"
                  id="formats"
                  role="group"
                  aria-label="Formato de respuesta"
                >
                  <button class="action" type="button" data-format="facil"
                    >Lectura fácil</button
                  >
                  <button class="action" type="button" data-format="visual"
                    >Pictogramas</button
                  >
                  <button class="action" type="button" data-format="steps"
                    >Paso a paso</button
                  >
                </div>
                <button
                  class="action"
                  type="button"
                  id="words"
                  style="width: fit-content"
                  ><svg class="btn-svg" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg
                  ><span>Explicar palabras</span></button
                >
                <p id="word-info" hidden></p>
              </div>

              <div class="answer-source">
                <h3>Fuente de dónde sale</h3>
                <p id="reliability"></p>
                <p id="answer-source"></p>
                <details style="margin-top: 0.4rem">
                  <summary>Ver fragmento original</summary>
                  <p style="margin-top: 0.4rem"
                    ><mark id="original-source"></mark
                  ></p>
                </details>
              </div>
            </section>
          </div>
        </section>
`;
