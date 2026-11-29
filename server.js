require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const { validate } = require('deep-email-validator');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static('public'));
app.use(express.json());

const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

function isEmailValid(email) {
    if (!email || email.length > 254) return false;
    if (!emailRegex.test(email)) return false;

    const parts = email.split("@");
    if (parts[0].length > 64) return false;

    const domainParts = parts[1].split(".");
    if (domainParts.some(part => part.length > 63)) return false;

    return true;
}

async function verifyRecaptcha(token) {
    const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;
    const recaptchaUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${recaptchaSecret}&response=${token}`;

    const response = await fetch(recaptchaUrl, { method: 'POST' });
    const result = await response.json();

    return result.success;
}

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'contactform.html'));
});

app.post('/send-email', async (req, res) => {
    const { name, email, subject, message, 'g-recaptcha-response': recaptchaToken } = req.body;

    if (!name || !email || !subject || !message || !recaptchaToken) {
        return res.status(400).json({ status: 'error', message: 'Campos obrigatórios faltando!' });
    }

    const isRecaptchaValid = await verifyRecaptcha(recaptchaToken);

    if (!isRecaptchaValid) {
        return res.status(400).json({
            status: 'error',
            message: 'Verificação do reCAPTCHA falhou. Por favor, tente novamente.'
        });
    }

    const validationResult = await validate(email);

    if (!validationResult.valid || !isEmailValid(email)) {
        return res.status(400).json({
            status: 'error',
            message: 'Email não é válido. Por favor, tente novamente!'
        });
    }

    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: process.env.EMAIL_TO,
        replyTo: email,
        subject: subject,
        text: `From: ${name}\nEmail: ${email}\n\n${message}`
    };

    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.log('Erro:', error);
            return res.status(500).json({ status: 'error', message: 'Falha ao enviar email devido a erro no servidor.' });
        } else {
            console.log('Email enviado: ' + info.response);
            return res.status(200).json({
                status: 'success',
                message: 'Email enviado com sucesso'
            });
        }
    });
});

app.listen(PORT, () => {
    console.log(`Servidor funcionando na porta ${PORT}`);
});