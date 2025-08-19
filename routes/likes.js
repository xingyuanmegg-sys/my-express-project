const express = require("express");
const router = express.Router();
const { Course, Like, User } = require("../models");
const { success, failure } = require("../utils/responses");
const { NotFound } = require("http-errors");

/**
 * 点赞、取消赞
 * POST /likes
 */
router.post("/", async function (req, res) {
  try {
    const userId = req.userId;
    const { courseId } = req.body;
    //对该course进行点赞+1
    const course = await Course.findByPk(courseId);
    if (!course) {
      throw new NotFound("课程不存在");
    }

    //查询课程是否已经被点赞
    //该用户点赞是否有该课程
    const like = await Like.findOne({
      where: {
        courseId,
        userId,
      },
    });

    if (!like) {
      //未点赞，点赞+1
      await Like.create({ courseId, userId });
      await course.increment("likesCount");
      success(res, "点赞成功");
    } else {
      await like.destroy();
      await course.decrement("likesCount");
      success(res, "取消赞成功");
    }
  } catch (error) {
    failure(res, error);
  }
});

/**
 * 查询用户点赞的课程
 * GET /likes
 */
router.get("/", async function (req, res) {
  try {
    // //通过课程查询点赞的用户
    // const course = await Course.findByPk(1, {
    //   include: {
    //     model: User,
    //     as: "likeUsers",
    //   },
    // });
    // success(res, "查询当前课程点赞的用户成功", course);

    // //查询当前用户点赞过哪些课程
    // const user = await User.findByPk(req.userId, {
    //   include: {
    //     model: Course,
    //     as: "likeCourses",
    //   },
    // });
    // success(res, "查询当前用户点赞的课程成功", user);

    const query = req.query;
    const currentPage = Math.abs(Number(query.currentPage)) || 1;
    const pageSize = Math.abs(Number(query.pageSize)) || 10;
    const offset = pageSize * (currentPage - 1);
    //查询当前用户
    const user = await User.findByPk(req.userId);
    //查询当前用户点赞过的课程 //实现分页版
    const courses = await user.getLikeCourses({
      joinTableAttributes: [],
      attributes: { exclude: ["CategoryId", "UserId", "content"] },
      order: [["id", "ASC"]],
      limit: pageSize,
      offset: offset,
    });
    //计算总数
    const count = await user.countLikeCourses();
    success(res, "查询用户点赞的课程成功", {
      courses,
      pagination: {
        total: count,
        currentPage: currentPage,
        pageSize,
      },
    });
  } catch (error) {
    failure(res, error);
  }
});

module.exports = router;
