const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const logger = require("morgan");

//cors
const cors = require("cors");
require("dotenv").config();

const { mailConsumer } = require("./utils/rabbit-mq");
//开启消费者来进行监听
(async () => {
  await mailConsumer();
  //console.log("邮件消费者已经启动");
})();

//启动定时任务
const initScheduleTasks = require("./tasks");
initScheduleTasks();

const app = express();

app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

//跨域配置
app.use(cors());

//路由
const routes = require("./config/routes");
app.use(routes);

module.exports = app;
