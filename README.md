# Pictionary – Backend

A WebSocket server for the Pictionary frontend, enabling real-time drawing and chat in multiple rooms.

## Features

- Real-time chat and drawing in multiple rooms
- Unique user IDs and nicknames per room
- Join and leave rooms
- System messages and notifications
- Administrator console commands for managing rooms and users
- Broadcasts updates about available rooms and users to clients

Currently, there is no implementation for drawing queue, guessing words, or game rounds.

## Project Structure

```
server/
  index.js
  roomHandlers.js
  canvasHandlers.js
  broadcast.js
  commands.js
  helpers.js
  package.json
```

## Getting Started

1. Clone the repository.
2. Install dependencies:

   ```sh
   npm install
   ```

3. Start the server:

   ```sh
   node server.js
   ```

4. Connect the [Pictionary Client](https://github.com/warnishpl/pictionary-client-react) to ws://localhost:8080

## Requirements

- Node.js >= 18
- npm >= 9

## TODO

- Implement drawing queue (only one player draws at a time)
- Add game rounds and word guessing
- Track and display points for each user
- Authentication / login system
- Improved error handling and notifications
