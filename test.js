require('dotenv').config();
const { MailtrapClient } = require('mailtrap');
const nodemailer = require('nodemailer');

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function sendTestEmail() {
  const info = await transport.sendMail({
    from: process.env.EMAIL_FROM,
    to: "user@domain.com",
    subject: "Mailtrap Email Testing",
    html: '<h1>Mailtrap Email Testing</h1>',
    text: 'Mailtrap Email Testing'
  });
  console.log("Message sent: %s", info.messageId);
  return info;
}

const client = new MailtrapClient({
  token: process.env.MAILTRAP_TOKEN,
  testInboxId: process.env.TEST_INBOX_ID,
  accountId: process.env.ACCOUNT_ID
});

const inboxesClient = client.testing.inboxes;
const messagesClient = client.testing.messages;

sendTestEmail().then(() => {
  inboxesClient.getList()
    .then(async (inboxes) => {
      if (inboxes && inboxes.length > 0) {
        const firstInboxId = inboxes[0].id;
        console.log(`First inbox ID: ${firstInboxId}`);
        const messages = await messagesClient.get(firstInboxId);
        if (messages && messages.length > 0) {
          const firstMessageId = messages[0].id;
          console.log(`First message ID: ${firstMessageId}`);

          const analysis = await messagesClient.getHtmlAnalysis(firstInboxId, firstMessageId);
          console.log('Análise HTML:', analysis);

          const htmlMessage = await messagesClient.getHtmlMessage(firstInboxId, firstMessageId);
          console.log('Mensagem HTML:', htmlMessage);

          const textMessage = await messagesClient.getTextMessage(firstInboxId, firstMessageId);
          console.log('Mensagem de Texto:', textMessage);

          const headers = await messagesClient.getMailHeaders(firstInboxId, firstMessageId);
          console.log('Cabeçalhos de Email:', headers);

          const eml = await messagesClient.getMessageAsEml(firstInboxId, firstMessageId);
          console.log('Mensagem como EML:', eml);

          const htmlSource = await messagesClient.getMessageHtmlSource(firstInboxId, firstMessageId);
          console.log('Fonte HTML:', htmlSource);

          const rawMessage = await messagesClient.getRawMessage(firstInboxId, firstMessageId);
          console.log('Mensagem Bruta:', rawMessage);

          const spamScore = await messagesClient.getSpamScore(firstInboxId, firstMessageId);
          console.log('Spam Score:', spamScore);

          const emailMessage = await messagesClient.showEmailMessage(firstInboxId, firstMessageId);
          console.log('Mensagem de Email:', emailMessage);

          const updateStatus = await messagesClient.updateMessage(firstInboxId, firstMessageId, {
            isRead: false
          });
          console.log('Status de Atualização:', updateStatus);

          const response = await messagesClient.deleteMessage(firstInboxId, firstMessageId);
          console.log('Resposta de Exclusão:', response);
        } else {
          console.log('Nenhuma mensagem encontrada na primeira caixa de entrada.');
        }
      } else {
        console.log('Nenhuma caixa de entrada encontrada.');
      }
    })
    .catch(error => {
      console.error('Erro ao buscar caixas de entrada ou mensagens:', error);
    });
}).catch(console.error);