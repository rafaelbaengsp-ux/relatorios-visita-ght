# Nitro Gear 3D

Jogo de corrida para Android no espírito do Top Gear do SNES, com 3D simples.

- **Sprint:** 6 carros, trânsito e curvas, do ponto A ao B (cerca de 80 s).
- **Arrancada:** 1 contra 1 em 402 m ou 804 m. Na largada, segure ACELERAR com o ponteiro no verde. Depois, toque em MARCHA quando ele voltar ao verde.
- **Nitro:** recarrega sozinho com o tempo, nos dois modos.
- **Mapas:** São Paulo (entardecer), Tóquio (noite) e Itália (dia).
- **Carros:** Porsche 911 GT3 RS, LaFerrari, Lamborghini Aventador, BMW M4 CS, Dodge Challenger Demon e Corvette ZR1.

## Música

Em *Música*, escolha a fonte:

| Opção | Como toca | Exige |
|---|---|---|
| YouTube Music | No próprio app, em segundo plano. O jogo controla pausa e próxima | Premium para tocar em segundo plano |
| Player no jogo | Quadro do YouTube visível durante a corrida | Playlist pública ou não listada, e internet |
| Trilha do jogo | 2 faixas de nu metal e 2 de hip hop, sintetizadas pelo próprio jogo | Nada |

Para enviar a playlist: YouTube Music > playlist > Compartilhar > Nitro Gear (ou cole o link).

## Compilar

Requer JDK 17+ e o Android SDK 35 (`ANDROID_HOME`).

    ./gradlew assembleRelease     # app/build/outputs/apk/release/app-release.apk

O jogo fica em `app/src/main/assets/www` e também abre em qualquer navegador via servidor HTTP
(setas, espaço = nitro, E = marcha, Esc = pausa). `MainActivity.java` é só a casca nativa.

## Equilíbrio entre os carros

Os atributos de cada carro somam 28. `tools/balance.mjs` simula os 6 carros em todas as pistas, com um piloto
perfeito e com um estilo "dedo no celular", e grava um ajuste fino em `js/balance.js`.
Rode após mexer em carros, pistas ou física:

    npm run balance && npm test

## Antes de publicar na Play Store

- `app/teste.keystore` é uma chave de teste pública: crie a sua.
- Nomes de carros e marcas são registrados: publicar exige licença ou nomes fictícios.
