const nodemailer = require("nodemailer");
const { failure } = require("./responses");
const logger = require("./logger");
//这里是我们给客户发
//所以可以将我们的账户信息放在环境变量中
// Create a test account or replace with real credentials.
//发送箱配置
const transporter = nodemailer.createTransport({
  service: process.env.MAILER_SERVICE,
  auth: {
    user: process.env.MAILER_USER,
    pass: process.env.GOOGLE_APP_PASSWORD,
  },
});
// Wrap in an async IIFE so we can use await.
//发送邮件
const sendMail = async (email, subject, html) => {
  try {
    await transporter.sendMail({
      from: process.env.MAILER_USER,
      to: email,
      subject,
      html, // HTML body: 发送的内容
    });
  } catch (err) {
    // console.log(err);
    // failure(res, err);

    //修改：不用发送结果，只要记录
    logger.error("邮件发送失败", err);
  }
};

module.exports = sendMail;
