const mongoose = require("mongoose");

const voteSchema = new mongoose.Schema({
    // Ссылка на пользователя, который голосует (кто)
    voter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    // Ссылка на пользователя, за которого голосуют (за кого)
    target: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    // Значение голоса (+1 или -1)
    value: {
        type: Number,
        enum: [1, -1], // Ограничиваем только +1 и -1
        required: true,
    },
    // Время создания голоса (для проверки "1 час")
    created_at: {
        type: Date,
        default: Date.now,
        index: true, 
    }
});

// Уникальный индекс: Пользователь может проголосовать только ОДИН раз за каждого target.
voteSchema.index({ voter: 1, target: 1 }, { unique: true });

module.exports = mongoose.model("Vote", voteSchema);