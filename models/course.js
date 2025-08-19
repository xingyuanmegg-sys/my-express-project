'use strict';
const { Model } = require('sequelize');
const moment = require('moment/moment');
moment.locale('zh-cn');
//导入meilisearch和清除缓存的文件
const { coursesIndex } = require('../utils/meilisearch');
const { getKeysByPattern, delKey } = require('../utils/redis');

/**
 * 清除缓存
 * @param course
 * @returns {Promise<void>}
 */
async function clearCache(course = null) {
  //
  let keys = await getKeysByPattern('courses:*');
  if (keys.length !== 0) {
    await delKey(keys);
  }
  if (course) {
    await delKey(`course:${course.id}`);
  }
}

module.exports = (sequelize, DataTypes) => {
  class Course extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */

    //chapter 30:为course中显示别的类别的信息来添加关联
    static associate(models) {
      models.Course.belongsTo(models.Category, { as: 'category' });
      models.Course.belongsTo(models.User, { as: 'user' });
      models.Course.hasMany(models.Chapter, { as: 'chapters' });
      models.Course.belongsToMany(models.User, {
        through: models.Like,
        foreignKey: 'courseId',
        as: 'likeUsers',
      });
    }
  }
  Course.init(
    {
      categoryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          notNull: { msg: '分类ID必须填写。' },
          notEmpty: { msg: '分类ID不能为空。' },
          async isPresent(value) {
            const category = await sequelize.models.Category.findByPk(value);
            if (!category) {
              throw new Error(`ID为：${value} 的分类不存在。`);
            }
          },
        },
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          notNull: { msg: '用户ID必须填写。' },
          notEmpty: { msg: '用户ID不能为空。' },
          async isPresent(val) {
            const user = await sequelize.models.User.findByPk(val);
            if (!user) {
              throw new Error(`ID 为：${val} 的用户不存在`);
            }
          },
        },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notNull: { msg: '名称必须填写。' },
          notEmpty: { msg: '名称不能为空。' },
          len: { args: [2, 45], msg: '名称长度必须是2 ~ 45之间。' },
        },
      },
      image: {
        type: DataTypes.STRING,
        validate: {
          isUrl: { msg: '图片地址不正确。' },
        },
      },
      recommended: {
        type: DataTypes.BOOLEAN,
        validate: {
          isIn: {
            args: [[true, false]],
            msg: '是否推荐的值必须是，推荐：true 不推荐：false。',
          },
        },
      },
      introductory: {
        type: DataTypes.BOOLEAN,
        validate: {
          isIn: {
            args: [[true, false]],
            msg: '是否入门课程的值必须是，推荐：true 不推荐：false。',
          },
        },
      },
      content: DataTypes.TEXT,
      likesCount: DataTypes.INTEGER,
      chaptersCount: DataTypes.INTEGER,
      createdAt: {
        type: DataTypes.DATE,
        get() {
          return moment(this.getDataValue('createdAt')).format('LL');
        },
      },
      updatedAt: {
        type: DataTypes.DATE,
        get() {
          return moment(this.getDataValue('updatedAt')).format('LL');
        },
      },
      free: {
        type: DataTypes.BOOLEAN,
        validate: {
          isIn: {
            args: [[true, false]],
            msg: '是否免费课程的值必须是，推荐：true 不推荐：false。',
          },
        },
      },
    },
    {
      hooks: {
        //这里的course参数代表正在操作的课程
        afterCreate: async (course) => {
          //课程创建后要清除缓存，添加meilisearch
          await coursesIndex.addDocuments([
            {
              id: course.id,
              name: course.name,
              image: course.image || null,
              content: course.content || null,
              likesCount: course.likesCount || 0,
              updatedAt: course.updatedAt,
            },
          ]);
          await clearCache();
        },
        afterUpdate: async (course) => {
          //课程更新后要进行清除缓存和更新meilisearch
          await coursesIndex.updateDocuments([
            {
              id: course.id,
              name: course.name,
              image: course.image,
              content: course.content,
              likesCount: course.likesCount,
              updatedAt: course.updatedAt,
            },
          ]);
          await clearCache(course);
        },
        afterDestroy: async (course) => {
          //删除课程后也要进行清除缓存和删除meilisearch中数据
          await coursesIndex.deleteDocument(course.id);
          await clearCache(course);
        },
      },
      sequelize,
      modelName: 'Course',
    }
  );
  return Course;
};
