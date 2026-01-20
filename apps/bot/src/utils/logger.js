// Copyright 2025 _kazuzu
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

const fs = require("fs");
const path = require("path");
const logPath = path.join(__dirname, "../../command.log");

function logCommand(user, command, args = []) {
  const line = `[${new Date().toISOString()}] ${
    user.tag
  } ran /${command} ${args.join(" ")}\n`;
  fs.appendFileSync(logPath, line, "utf8");
}
module.exports = { logCommand };
