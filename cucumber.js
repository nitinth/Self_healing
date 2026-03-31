module.exports = {
  default: {
    paths: ["features/**/*.feature"],
    require: ["src/support/**/*.ts", "src/steps/**/*.ts"],
    requireModule: ["ts-node/register"],
    format: ["progress", "json:reports/cucumber-report.json"]
  }
};
