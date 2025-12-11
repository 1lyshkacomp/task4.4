<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <title>JWT 4.4 Рейтинг</title>
    <style>
        body { font-family: sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; }
        .card { border: 1px solid #ccc; padding: 15px; margin-bottom: 20px; border-radius: 8px; }
        .hidden { display: none; }
        input { display: block; margin-bottom: 10px; width: 100%; padding: 8px; box-sizing: border-box; }
        button { cursor: pointer; padding: 8px 15px; background: #007bff; color: white; border: none; border-radius: 4px; }
        h2 { margin-top: 0; }
    </style>
  </head>
  <body>
    <div id="auth-section">
      <div class="card">
        <h2>1. Регистрация</h2>
        <input id="reg-nick" placeholder="Никнейм" />
        <input id="reg-pass" type="password" placeholder="Пароль" />
        <button onclick="register()">Зарегистрироваться</button>
      </div>

      <div class="card">
        <h2>2. Вход</h2>
        <input id="login-nick" placeholder="Никнейм" />
        <input id="login-pass" type="password" placeholder="Пароль" />
        <button onclick="login()">Войти</button>
      </div>
    </div>

    <div id="profile-section" class="hidden">
      <div class="card">
        <h2>👤 Мой Профиль</h2>
        <p><strong>Роль:</strong> <span id="user-role"></span></p>
        <p><strong>Ник:</strong> <span id="user-nick"></span></p>
        <p><strong>Рейтинг:</strong> <span id="user-rating"></span></p>
        <hr />
        <button onclick="logout()" style="background: #6c757d; margin-top: 10px">Выйти</button>
      </div>
    </div>

    <script src="app.js"></script>
  </body>
</html>