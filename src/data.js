export const moods = { joyful: { emoji: '◕‿◕', color: 'bg-butter', label: 'Joyful' }, calm: { emoji: '◡‿◡', color: 'bg-mint', label: 'Calm' }, tender: { emoji: '◕︵◕', color: 'bg-lavender', label: 'Tender' }, tired: { emoji: '−‿−', color: 'bg-rose', label: 'Tired' } }

export const seedEntries = [
  { id: 1, day: 3, mood: 'joyful', title: 'Little wins', body: 'I finally took the long way home and found a tiny bakery with the warmest light. I want to remember that ordinary days can still hold little treasures.', summary: 'A bright, unhurried day full of small discoveries and gentle optimism.', audio: false, chat: [] },
  { id: 2, day: 9, mood: 'calm', title: 'A quiet Sunday', body: 'Made soup, put my phone in another room, and let the afternoon be slow. I feel a bit more like myself.', summary: 'A restorative, quiet Sunday centred on rest and simple rituals.', audio: true, chat: [{ role: 'user', text: 'I feel guilty for resting today.' }, { role: 'ai', text: 'Rest is not something you need to earn. What felt most nourishing about the slower pace?' }] },
  { id: 3, day: 15, mood: 'tender', title: 'Missing home', body: 'I called mum after dinner. Her voice made the room feel less empty. I miss home, but I am learning how to carry it with me.', summary: 'A tender reflection on homesickness, connection, and carrying home forward.', audio: true, chat: [{ role: 'user', text: 'I miss home more than I expected.' }, { role: 'ai', text: 'That makes sense. Missing it is also evidence of how deeply you are loved there.' }] },
  { id: 4, day: 18, mood: 'joyful', title: 'A very good coffee', body: 'The barista drew a tiny bear in my latte. It was silly, sweet, and exactly what I needed.', summary: 'A small moment of unexpected delight.', audio: false, chat: [] }
]

export const blankEntry = { id: Date.now(), day: 18, mood: 'calm', title: 'Untitled thought', body: '', summary: '', audio: false, chat: [] }
