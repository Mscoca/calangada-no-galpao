// Medidas reais dos sprites (assets/fighters/<id>/<pose>.png), extraidas do canal alfa.
// Tudo em fracao da altura da imagem. O eixo X e relativo aos pes do lutador, virado para a direita.
//   anchor: deslocamento dos pes em relacao ao centro da imagem   top: topo do corpo
//   back/front: costas e frente do tronco (sem bracos/pernas esticados)
//   reach/tipY: ponta do golpe (punho ou pe)
// Se trocar um sprite, atualize a entrada dele; lutador sem entrada usa width/height do roster.json.

// O sprite e desenhado com height * SPRITE_SCALE pixels de altura (usado no motor e no cliente).
export const SPRITE_SCALE = 1.22;

// Achatamento usado quando o lutador nao tem crouch.png.
export const CROUCH_SQUASH = 0.76;

export const SPRITE_METRICS = {
  airto: {
    block: { anchor: -0.002, top: 0.924, back: -0.191, front: 0.216, reach: 0.283, tipY: 0.166 },
    crouch: { anchor: -0.021, top: 0.762, back: -0.216, front: 0.237, reach: 0.29, tipY: 0.232 },
    hit: { anchor: 0.07, top: 0.855, back: -0.382, front: 0.112, reach: 0.158, tipY: 0.221 },
    idle: { anchor: -0.001, top: 0.991, back: -0.195, front: 0.188, reach: 0.246, tipY: 0.42 },
    kick: { anchor: -0.096, top: 0.972, back: -0.187, front: 0.127, reach: 0.483, tipY: 0.835 },
    punch: { anchor: -0.05, top: 0.97, back: -0.172, front: 0.204, reach: 0.371, tipY: 0.828 }
  },
  drago: {
    block: { anchor: -0.002, top: 0.929, back: -0.133, front: 0.19, reach: 0.254, tipY: 0.07 },
    crouch: { anchor: -0.004, top: 0.801, back: -0.128, front: 0.232, reach: 0.263, tipY: 0.429 },
    hit: { anchor: 0.02, top: 0.914, back: -0.249, front: 0.016, reach: 0.322, tipY: 0.145 },
    idle: { anchor: -0.001, top: 0.992, back: -0.12, front: 0.171, reach: 0.242, tipY: 0.423 },
    kick: { anchor: -0.083, top: 0.992, back: -0.153, front: 0.101, reach: 0.541, tipY: 0.85 },
    punch: { anchor: -0.053, top: 0.905, back: -0.16, front: 0.248, reach: 0.466, tipY: 0.76 }
  },
  ju: {
    block: { anchor: -0.001, top: 0.919, back: -0.198, front: 0.246, reach: 0.292, tipY: 0.44 },
    hit: { anchor: 0.056, top: 0.971, back: -0.436, front: 0.058, reach: 0.263, tipY: 0.177 },
    idle: { anchor: 0.0, top: 0.992, back: -0.204, front: 0.233, reach: 0.304, tipY: 0.404 },
    kick: { anchor: -0.111, top: 0.99, back: -0.19, front: 0.184, reach: 0.605, tipY: 0.887 },
    punch: { anchor: -0.086, top: 0.977, back: -0.253, front: 0.232, reach: 0.484, tipY: 0.81 },
    special: { anchor: -0.109, top: 0.927, back: -0.227, front: 0.258, reach: 0.529, tipY: 0.699 }
  },
  leozin: {
    block: { anchor: -0.002, top: 0.955, back: -0.153, front: 0.166, reach: 0.228, tipY: 0.438 },
    crouch: { anchor: -0.031, top: 0.797, back: -0.137, front: 0.169, reach: 0.229, tipY: 0.573 },
    hit: { anchor: -0.013, top: 0.91, back: -0.163, front: 0.199, reach: 0.272, tipY: 0.437 },
    idle: { anchor: -0.002, top: 0.966, back: -0.165, front: 0.128, reach: 0.208, tipY: 0.069 },
    kick: { anchor: -0.049, top: 0.991, back: -0.196, front: 0.095, reach: 0.423, tipY: 0.905 },
    punch: { anchor: -0.027, top: 0.957, back: -0.208, front: 0.143, reach: 0.343, tipY: 0.816 }
  },
  pedro: {
    block: { anchor: -0.002, top: 0.945, back: -0.126, front: 0.162, reach: 0.243, tipY: 0.072 },
    hit: { anchor: 0.029, top: 0.898, back: -0.26, front: 0.152, reach: 0.26, tipY: 0.102 },
    idle: { anchor: 0.0, top: 0.985, back: -0.139, front: 0.155, reach: 0.24, tipY: 0.401 },
    kick: { anchor: -0.111, top: 0.993, back: -0.196, front: 0.087, reach: 0.485, tipY: 0.911 },
    punch: { anchor: -0.112, top: 0.957, back: -0.181, front: 0.153, reach: 0.467, tipY: 0.798 },
    special: { anchor: -0.08, top: 0.959, back: -0.144, front: 0.187, reach: 0.435, tipY: 0.779 }
  },
  renato: {
    block: { anchor: -0.002, top: 0.98, back: -0.159, front: 0.136, reach: 0.199, tipY: 0.207 },
    crouch: { anchor: -0.008, top: 0.814, back: -0.182, front: 0.191, reach: 0.224, tipY: 0.428 },
    hit: { anchor: 0.037, top: 0.931, back: -0.216, front: 0.155, reach: 0.224, tipY: 0.333 },
    idle: { anchor: -0.028, top: 0.993, back: -0.158, front: 0.153, reach: 0.269, tipY: 0.702 },
    kick: { anchor: -0.074, top: 0.985, back: -0.167, front: 0.116, reach: 0.474, tipY: 0.868 },
    punch: { anchor: -0.101, top: 0.95, back: -0.118, front: 0.242, reach: 0.509, tipY: 0.763 }
  },
  sauro: {
    block: { anchor: -0.001, top: 0.971, back: -0.16, front: 0.201, reach: 0.25, tipY: 0.476 },
    crouch: { anchor: 0.0, top: 0.822, back: -0.179, front: 0.199, reach: 0.25, tipY: 0.41 },
    hit: { anchor: -0.002, top: 0.983, back: -0.154, front: 0.239, reach: 0.301, tipY: 0.55 },
    idle: { anchor: -0.001, top: 0.992, back: -0.156, front: 0.187, reach: 0.256, tipY: 0.353 },
    kick: { anchor: -0.104, top: 0.985, back: -0.177, front: 0.111, reach: 0.503, tipY: 0.889 },
    punch: { anchor: -0.104, top: 0.956, back: -0.146, front: 0.229, reach: 0.506, tipY: 0.772 }
  },
  scoca: {
    block: { anchor: -0.003, top: 0.916, back: -0.149, front: 0.211, reach: 0.244, tipY: 0.452 },
    hit: { anchor: -0.028, top: 0.933, back: -0.059, front: 0.25, reach: 0.388, tipY: 0.662 },
    idle: { anchor: -0.002, top: 0.958, back: -0.164, front: 0.175, reach: 0.235, tipY: 0.425 },
    kick: { anchor: -0.119, top: 0.993, back: -0.164, front: 0.151, reach: 0.569, tipY: 0.909 },
    punch: { anchor: -0.091, top: 0.904, back: -0.125, front: 0.252, reach: 0.505, tipY: 0.759 },
    special: { anchor: -0.119, top: 0.927, back: -0.142, front: 0.295, reach: 0.562, tipY: 0.621 }
  },
  vitao: {
    block: { anchor: -0.002, top: 0.953, back: -0.164, front: 0.185, reach: 0.24, tipY: 0.188 },
    hit: { anchor: -0.017, top: 0.971, back: -0.12, front: 0.243, reach: 0.356, tipY: 0.841 },
    idle: { anchor: 0.0, top: 0.993, back: -0.175, front: 0.159, reach: 0.221, tipY: 0.408 },
    kick: { anchor: 0.01, top: 0.97, back: -0.23, front: 0.077, reach: 0.458, tipY: 0.856 },
    punch: { anchor: -0.091, top: 0.97, back: -0.141, front: 0.223, reach: 0.475, tipY: 0.808 },
    special: { anchor: -0.09, top: 0.966, back: -0.152, front: 0.231, reach: 0.469, tipY: 0.782 }
  }
};
