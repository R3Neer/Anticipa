const vistaAcceso = String.raw`
    <!-- CABECERA SUPERIOR -->
    <header class="top">
      <div class="frame">
        <div class="top-left">
          <button
            type="button"
            class="brand"
            id="brand-escape-hatch"
            title="Volver a la pantalla de inicio"
            ><span class="brand-mark" aria-hidden="true">A</span>
            Anticipa</button
          >

          <!-- SELECTOR DE DI ASIGNADOS (SOLO VISIBLE PARA EL TUTOR) -->
          <div class="di-selector-bar" id="tutor-di-selector" hidden>
            <label for="active-di-select">Persona acompañada:</label>
            <select
              id="active-di-select"
              aria-label="Seleccionar persona con DI"
            ></select>
            <span
              class="notif-badge"
              id="tutor-global-badge"
              title="Tareas pendientes en total"
              >2</span
            >
          </div>
        </div>

        <!-- CUENTA GUARDADA ARRIBA A LA DERECHA (SOLO VISIBLE TRAS INICIAR SESIÓN) -->
        <div class="account" id="account" hidden>
          <button
            class="action account-toggle"
            id="account-toggle"
            type="button"
            aria-expanded="false"
            aria-controls="account-card"
          >
            <span class="avatar" id="header-avatar" aria-hidden="true">C</span>
            <span id="header-username">Carlos</span>
          </button>
          <section
            class="account-card"
            id="account-card"
            aria-labelledby="account-name"
            hidden
          >
            <h2 id="account-name">Carlos</h2>
            <p id="account-role">Persona con DI</p>
            <div class="actions" style="margin-top: 0.85rem">
              <button
                class="action"
                id="logout-btn"
                type="button"
                style="border-color: #c94a4a; color: #9e2a2b"
                >Cerrar sesión</button
              >
              <button class="action" id="account-close" type="button"
                >Cerrar</button
              >
            </div>
          </section>
        </div>
      </div>
    </header>

    <!-- ================= PANTALLA DE LOGIN / REGISTRO ================= -->
    <section
      class="auth-screen"
      id="auth-screen"
      aria-labelledby="auth-heading"
    >
      <div class="auth-card">
        <div class="auth-tabs" role="tablist">
          <button
            type="button"
            class="action"
            id="tab-login-di"
            aria-pressed="true"
            >Soy Usuario (DI)</button
          >
          <button
            type="button"
            class="action"
            id="tab-login-tutor"
            aria-pressed="false"
            >Soy Mediador</button
          >
        </div>

        <!-- LOGIN USUARIO CON DI -->
        <div id="panel-login-di">
          <h1 id="auth-heading">Entrar a mi plan</h1>
          <p class="sub"
            >Escribe tu nombre de usuario. Tu mediador aprobará tu entrada.</p
          >
          <form class="auth-form" id="form-login-di">
            <div>
              <label for="di-username-input">Tu nombre de usuario</label>
              <input
                id="di-username-input"
                required
                placeholder="Ej.: Carlos o María"
                autocomplete="username"
              />
            </div>
            <button type="submit" class="action primary">Pedir entrada</button>
          </form>

          <!-- ESTADO DE ESPERA VALIDACIÓN DEL TUTOR -->
          <div
            class="waiting-box"
            id="di-waiting-box"
            hidden
            style="margin-top: 1rem"
          >
            <div class="pulse-dot" aria-hidden="true"></div>
            <strong id="waiting-user-label"
              >Esperando a que Laura valide a Carlos...</strong
            >
            <button
              type="button"
              class="action primary"
              id="btn-trivial-continue"
              >Continuar (Simular validación del tutor) →</button
            >
            <button
              type="button"
              class="action"
              id="btn-cancel-wait"
              style="min-height: 38px; font-size: 0.9rem"
              >Cambiar nombre</button
            >
          </div>
        </div>

        <!-- LOGIN / REGISTRO MEDIADOR -->
        <div id="panel-login-tutor" hidden>
          <h1 id="tutor-auth-heading">Acceso Mediador</h1>
          <p class="sub" id="tutor-auth-sub"
            >Entra con tu cuenta para gestionar los planes y validar accesos.</p
          >

          <form class="auth-form" id="form-login-tutor">
            <div>
              <label for="tutor-name-input">Nombre del mediador</label>
              <input id="tutor-name-input" required value="Laura" />
            </div>
            <div>
              <label for="tutor-pass-input">Contraseña</label>
              <input
                id="tutor-pass-input"
                type="password"
                required
                value="1234"
              />
            </div>
            <button type="submit" class="action primary"
              >Entrar como Mediador</button
            >
            <button
              type="button"
              class="action"
              id="toggle-tutor-register"
              style="border: 0; box-shadow: none; text-decoration: underline"
              >¿No tienes cuenta? Regístrate como Mediador</button
            >
          </form>

          <form class="auth-form" id="form-register-tutor" hidden>
            <div>
              <label for="reg-tutor-name">Tu nombre completo</label>
              <input
                id="reg-tutor-name"
                required
                placeholder="Ej.: Laura Gómez"
              />
            </div>
            <div>
              <label for="reg-tutor-email">Correo electrónico</label>
              <input
                id="reg-tutor-email"
                type="email"
                required
                placeholder="laura@centro.org"
              />
            </div>
            <div>
              <label for="reg-tutor-pass">Crea una contraseña</label>
              <input id="reg-tutor-pass" type="password" required />
            </div>
            <button type="submit" class="action primary"
              >Crear cuenta y entrar</button
            >
            <button
              type="button"
              class="action"
              id="toggle-tutor-login"
              style="border: 0; box-shadow: none; text-decoration: underline"
              >Ya tengo cuenta · Volver</button
            >
          </form>
        </div>
      </div>
    </section>
`;
