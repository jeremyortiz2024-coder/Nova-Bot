import config from '../../config.js'

export default {
  name: ['owner', 'dueño'],
  description: 'Muestra la información de los dueños del bot',
  category: 'info',
  ownerOnly: false,

  async run({ sock, from, msg }) {
    const numJeremy = '584162725862'
    const numAzrael = '584147054112'

    const vcardJeremy = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'FN:Jeremy',
      'ORG:Jeremy;',
      `TEL;type=CELL;type=VOICE;waid=${numJeremy}:+${numJeremy}`,
      'END:VCARD'
    ].join('\n')

    const vcardAzrael = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'FN:Azrael',
      'ORG:Azrael;',
      `TEL;type=CELL;type=VOICE;waid=${numAzrael}:+${numAzrael}`,
      'END:VCARD'
    ].join('\n')

    await sock.sendMessage(from, {
      contacts: {
        displayName: 'Jeremy y Azrael',
        contacts: [
          { vcard: vcardJeremy },
          { vcard: vcardAzrael }
        ]
      }
    }, { quoted: msg })
  }
}
