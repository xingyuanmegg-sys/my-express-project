const express = require('express');
const router = express.Router();

//中间件
const adminAuth = require('../middlewares/admin-auth');
const userAuth = require('../middlewares/user-auth');

//前台路由文件
const indexRouter = require('../routes/index');
const usersRouter = require('../routes/users');
const categoriesRouter = require('../routes/categories');
const chaptersRouter = require('../routes/chapters');
const coursesRouter = require('../routes/courses');
const articlesRouter = require('../routes/articles');
const settingsRouter = require('../routes/settings');
const searchRouter = require('../routes/search');
const authRouter = require('../routes/auth');
const likesRouter = require('../routes/likes');
const uploadsRouter = require('../routes/uploads');
const captchaRouter = require('../routes/captcha');
const membershipsRouter = require('../routes/memberships');
const ordersRouter = require('../routes/orders');
//const alipayRouter = require("../routes/alipay");
//const postsRouter = require("../routes/posts");
const wechatRouter = require('../routes/wechat');

//后台路由文件
const adminArticlesRouter = require('../routes/admin/articles');
const adminCategoriesRouter = require('../routes/admin/categories');
const adminSettingRouter = require('../routes/admin/settings');
const adminUserRouter = require('../routes/admin/users');
const adminCourseRouter = require('../routes/admin/courses');
const adminChapterRouter = require('../routes/admin/chapters');
const adminChartsRouter = require('../routes/admin/charts');
const adminAuthRouter = require('../routes/admin/auth');
const adminAttachmentsRouter = require('../routes/admin/attachments');
const adminLogsRouter = require('../routes/admin/logs');
const adminMembershipsRouter = require('../routes/admin/memberships');
const adminOrdersRouter = require('../routes/admin/orders');

//前台路由配置
router.use('/', indexRouter);
router.use('/users', userAuth, usersRouter);
router.use('/categories', categoriesRouter);
router.use('/chapters', userAuth, chaptersRouter);
router.use('/courses', coursesRouter);
router.use('/articles', articlesRouter);
router.use('/settings', settingsRouter);
router.use('/search', searchRouter);
router.use('/auth', authRouter);
router.use('/likes', userAuth, likesRouter);
router.use('/uploads', userAuth, uploadsRouter);
router.use('/captcha', captchaRouter);
router.use('/memberships', membershipsRouter);
router.use('/orders', userAuth, ordersRouter);
//router.use("/alipay", alipayRouter); 仅测试
router.use('/wechat', wechatRouter);

//router.use("/posts", postsRouter);

//后台路由配置
router.use('/admin/articles', adminAuth, adminArticlesRouter);
router.use('/admin/categories', adminAuth, adminCategoriesRouter);
router.use('/admin/settings', adminAuth, adminSettingRouter);
router.use('/admin/users', adminAuth, adminUserRouter);
router.use('/admin/courses', adminAuth, adminCourseRouter);
router.use('/admin/chapters', adminAuth, adminChapterRouter);
router.use('/admin/charts', adminAuth, adminChartsRouter);
router.use('/admin/auth', adminAuthRouter);
router.use('/admin/attachments', adminAuth, adminAttachmentsRouter);
router.use('/admin/logs', adminAuth, adminLogsRouter);
router.use('/admin/memberships', adminAuth, adminMembershipsRouter);
router.use('/admin/orders', adminAuth, adminOrdersRouter);

module.exports = router;
