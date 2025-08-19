const { failure, success } = require("../utils/responses");
const { getKey } = require("../utils/redis");
const { BadRequest } = require("http-errors");

module.exports = async (req, res, next) => {
  try {
    const { captchaKey, captchaText } = req.body;

    //验证
    if (!captchaText) {
      throw new BadRequest("验证码不能为空");
    }
    //通过key从redis中找并验证
    const captcha = await getKey(captchaKey);
    if (!captcha) {
      throw new BadRequest("验证码已过期");
    }
    //找到，进行对比
    if (captcha.toLowerCase() !== captchaText.toLowerCase()) {
      throw new BadRequest("验证码不正确");
    }
    next();
  } catch (err) {
    failure(res, err);
  }
};
