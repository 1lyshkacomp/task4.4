require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Vote = require("./models/Vote"); // <-- ИМПОРТ НОВОЙ МОДЕЛИ

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "secretKey123";
const ONE_HOUR = 60 * 60 * 1000; // 3600000 миллисекунд

// Middleware
app.use(express.json());
app.use(express.static("public")); 

// --- Подключение к БД ---
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected!"))
  .catch((err) => console.error("❌ DB Error:", err.message));

// --- Middleware: Проверка JWT ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; 

  if (!token) return res.status(401).json({ error: "Token required" });

  jwt.verify(token, JWT_SECRET, (err, userPayload) => {
    if (err) return res.status(403).json({ error: "Invalid token" });
    req.user = userPayload; // { userId, role }
    next();
  });
};

// --- Роуты из 4.3 (сокращены) ---

// 1. Регистрация
app.post("/api/register", async (req, res) => {
  try {
    const { nickname, password } = req.body;
    const user = new User({ nickname });
    user.setPassword(password);
    await user.save();
    res.status(201).json({ message: "User created" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Логин (Исправлено: добавлено +iterations)
app.post("/api/login", async (req, res) => {
  const { nickname, password } = req.body;
  const user = await User.findOne({ nickname, deletedAt: null }).select(
    "+passwordHash +salt +iterations +role"
  );
  if (!user || !user.checkPassword(password)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, {
    expiresIn: "24h",
  });
  res.json({ token, role: user.role });
});

// 3. Получить профиль (Теперь включает рейтинг)
app.get("/api/me", authenticateToken, async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  res.setHeader("Last-Modified", new Date(user.updated_at).toUTCString());
  res.json({
    nickname: user.nickname,
    role: user.role,
    rating: user.rating, // <-- НОВОЕ ПОЛЕ
  });
});

// --- РОУТ ДЛЯ ГОЛОСОВАНИЯ (НОВЫЙ РОУТ 4.4) ---
app.post("/api/users/:targetId/vote", authenticateToken, async (req, res) => {
    const targetId = req.params.targetId;
    const voterId = req.user.userId;
    let voteValue = req.body.value; // +1, -1, или 0 для отмены

    // 1. Валидация: Только +1 или -1
    if (voteValue !== 1 && voteValue !== -1 && voteValue !== 0) {
        return res.status(400).json({ error: "Invalid vote value. Must be 1, -1, or 0 (withdraw)." });
    }

    // 2. Валидация: Нельзя голосовать за себя
    if (voterId === targetId) {
        return res.status(400).json({ error: "Cannot vote for yourself." });
    }
    
    // Преобразуем ID в объекты
    const voterObjectId = new mongoose.Types.ObjectId(voterId);
    const targetObjectId = new mongoose.Types.ObjectId(targetId);

    // 3. Проверка лимита: Не более 1 раза в час (для любого голоса)
    const lastVote = await Vote.findOne({ voter: voterObjectId }).sort({ created_at: -1 });
    if (lastVote && (Date.now() - lastVote.created_at.getTime() < ONE_HOUR)) {
        return res.status(429).json({ error: "You can only vote once per hour." });
    }

    // 4. Проверяем, есть ли уже голос от этого voter за этого target
    const existingVote = await Vote.findOne({ voter: voterObjectId, target: targetObjectId });
    
    // --- Логика голосования ---

    if (existingVote) {
        // A. Отмена голоса (voteValue = 0)
        if (voteValue === 0) {
            await existingVote.deleteOne(); // Удаляем запись о голосе
            // Откатываем рейтинг: если был +1, добавляем -1; если был -1, добавляем +1
            await User.findByIdAndUpdate(targetObjectId, { $inc: { rating: -existingVote.value } });
            return res.json({ message: "Vote successfully withdrawn." });
        }

        // B. Изменение голоса (+1 -> -1 или -1 -> +1)
        if (existingVote.value !== voteValue) {
            // Разница будет: (+1) - (-1) = 2, или (-1) - (+1) = -2
            const difference = voteValue - existingVote.value; 
            
            // Обновляем запись о голосе
            existingVote.value = voteValue;
            existingVote.created_at = Date.now(); // Обновляем время (новый голос)
            await existingVote.save();

            // Обновляем рейтинг
            await User.findByIdAndUpdate(targetObjectId, { $inc: { rating: difference } });
            return res.json({ message: "Vote successfully changed." });
        } else {
             // C. Повторный голос с тем же значением
            return res.status(400).json({ error: "You have already cast this exact vote." });
        }
    } else {
        // D. Новый голос (Нет существующего)
        if (voteValue === 0) {
            return res.status(400).json({ error: "Cannot withdraw a vote that does not exist." });
        }
        
        // Создаем новую запись о голосе
        const newVote = new Vote({ voter: voterObjectId, target: targetObjectId, value: voteValue });
        await newVote.save();
        
        // Обновляем рейтинг
        await User.findByIdAndUpdate(targetObjectId, { $inc: { rating: voteValue } });
        return res.status(201).json({ message: "New vote successfully recorded." });
    }
});


// --- Запуск сервера ---
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));