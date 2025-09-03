// Usuwa niechciane spacje
export function trimString(str) {
  if (!str) return "";
  return str.replace(/\s+/g, " ").trim();
}

// Zwraca unikalny nick
export function getUniqueNickname(user, roomClients) {
  let nickname = user;
  let counter = 1;

  // Sprawdza, czy nick już istnieje
  const isTaken = (name) => {
    for (const client of roomClients) {
      if (client.user === name) return true;
    }
    return false;
  };

  while (isTaken(nickname)) {
    nickname = `${user}#${counter}`;
    counter++;
  }

  return nickname;
}
