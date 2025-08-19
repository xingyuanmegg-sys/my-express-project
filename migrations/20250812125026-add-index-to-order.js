"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addIndex("Orders", ["status", "createdAt"]); //这里是联和索引
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex("Orders", ["status", "createdAt"]);
  },
};
