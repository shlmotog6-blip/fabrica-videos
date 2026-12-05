require('dotenv').config();
const fs = require('fs');
const path = require('path');

async function gerar() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const texto = fs.readFileSync(path.join(__dirname, 'narracao.txt'), 'utf8').trim();
  const voiceId = 'pNInz6obpgDQGcFmaJgB';
  const url = 'https://api.elevenlabs.io/v1/text-to-speech/' + voiceId + '/with-timestamps';

  console.log('Enviando ' + texto.length + ' caracteres...');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: texto,
      model_id: 'eleven_multilingual_v2',
      voice_settings: { stability: 0.5, similarity_boost: 0.75 }
    })
  });

  if (!res.ok) {
    console.error('Erro API:', await res.text());
    process.exit(1);
  }

  const data = await res.json();
  fs.writeFileSync(path.join(__dirname, 'public', 'audio', 'narracao.mp3'), Buffer.from(data.audio_base64, 'base64'));
  fs.writeFileSync(path.join(__dirname, 'public', 'audio', 'timestamps.json'), JSON.stringify(data.alignment, null, 2));
  console.log('SUCESSO! narracao.mp3 e timestamps.json salvos!');
}

gerar();
