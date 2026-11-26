// ==========================================================
// camera.js - Dia 4 e Dia 6: câmera, galeria e exclusão
// RECURSO DE HARDWARE: câmera frontal e traseira
// ==========================================================

const areaCamera = document.querySelector("#area-camera");
const video = document.querySelector("#video");
const canvas = document.querySelector("#canvas");
const btnLigarCamera = document.querySelector("#btn-ligar-camera");
const btnFoto = document.querySelector("#btn-foto");
const btnTrocarCamera = document.querySelector("#btn-trocar-camera");
const inputFoto = document.querySelector("#input-foto");
const galeria = document.querySelector("#galeria");
const tituloGaleria = document.querySelector("#tituloGaleria");

let stream = null;
let cameraAtual = "environment";

// ---------- Ligar e desligar a câmera ----------

async function ligarCamera() {
  // Verifica se o navegador permite acessar a câmera
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    mostrarAviso("Câmera indisponível. Abra o app por HTTPS.");
    return;
  }

  desligarCamera();

  try {
    // Solicita permissão para utilizar a câmera
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: cameraAtual },
      audio: false,
    });

    video.srcObject = stream;
    video.classList.toggle("espelhado", cameraAtual === "user");

    areaCamera.classList.add("ligada");
    btnFoto.disabled = false;
    btnTrocarCamera.disabled = false;
    btnLigarCamera.textContent = "Desligar";
  } catch (erro) {
    console.log(erro);

    // Identifica quando o usuário nega a permissão
    if (
      erro.name === "NotAllowedError" ||
      erro.name === "PermissionDeniedError"
    ) {
      mostrarAviso("Você precisa permitir o uso da câmera.");
    } else if (erro.name === "NotFoundError") {
      mostrarAviso("Nenhuma câmera foi encontrada.");
    } else {
      mostrarAviso("Não foi possível abrir a câmera (" + erro.name + ").");
    }

    desligarCamera();
  }
}

function desligarCamera() {
  if (stream) {
    // Encerra todas as transmissões da câmera
    for (const track of stream.getTracks()) {
      track.stop();
    }

    stream = null;
  }

  video.srcObject = null;
  areaCamera.classList.remove("ligada");
  btnFoto.disabled = true;
  btnTrocarCamera.disabled = true;
  btnLigarCamera.textContent = "Ligar câmera";
}

function trocarCamera() {
  if (cameraAtual === "environment") {
    cameraAtual = "user";
  } else {
    cameraAtual = "environment";
  }

  ligarCamera();
}

btnLigarCamera.addEventListener("click", function () {
  if (stream) {
    desligarCamera();
  } else {
    ligarCamera();
  }
});

btnTrocarCamera.addEventListener("click", trocarCamera);

// ---------- Fotos e armazenamento ----------

function carregarFotos() {
  const salvas = localStorage.getItem("fotos");

  if (salvas) {
    try {
      return JSON.parse(salvas);
    } catch (erro) {
      console.error("Erro ao carregar fotos:", erro);
    }
  }

  return [];
}

let fotos = carregarFotos();

function salvarFotos() {
  try {
    localStorage.setItem("fotos", JSON.stringify(fotos));
  } catch (erro) {
    // Se o armazenamento estiver cheio, remove a foto mais antiga
    if (fotos.length > 1) {
      fotos.pop();

      mostrarAviso("Galeria cheia: a foto mais antiga foi removida.");

      salvarFotos();
    } else {
      mostrarAviso("Não foi possível salvar a foto. Armazenamento cheio.");
    }
  }
}

// ---------- Guardar imagem ----------

function guardarImagem(fonte, larguraOriginal, alturaOriginal) {
  if (!larguraOriginal || !alturaOriginal) {
    mostrarAviso("Não foi possível carregar a imagem.");
    return;
  }

  // Resolução da imagem de 1080 pixels
  const largura = 1080;
  const altura = Math.round((alturaOriginal / larguraOriginal) * largura);

  canvas.width = largura;
  canvas.height = altura;

  const contexto = canvas.getContext("2d");

  contexto.drawImage(fonte, 0, 0, largura, altura);

  // Qualidade da imagem em 0.95
  const imagem = canvas.toDataURL("image/jpeg", 0.95);

  // Solicita uma legenda antes de salvar a fotografia
  let legendaFoto = prompt("Legenda da foto:");

  // Define uma legenda padrão se o usuário cancelar ou deixar vazio
  if (legendaFoto === null || legendaFoto.trim() === "") {
    legendaFoto = "Foto sem legenda";
  } else {
    legendaFoto = legendaFoto.trim();
  }

  // Cria o objeto com imagem, legenda e data
  fotos.unshift({
    imagem: imagem,
    legenda: legendaFoto,
    data: new Date().toLocaleString("pt-BR"),
  });

  // Mantém no máximo 12 fotografias na galeria
  if (fotos.length > 12) {
    fotos.pop();
  }

  salvarFotos();
  mostrarGaleria();
}

// ---------- Tirar foto ----------

function tirarFoto() {
  if (!stream) {
    return;
  }

  guardarImagem(video, video.videoWidth, video.videoHeight);

  // Efeito de flash e vibração
  areaCamera.classList.remove("flash");

  void areaCamera.offsetWidth;

  areaCamera.classList.add("flash");

  vibrar(30);

  mostrarAviso("📸 Foto salva na galeria!");
}

btnFoto.addEventListener("click", tirarFoto);

// ---------- Selecionar foto do celular ----------

inputFoto.addEventListener("change", function () {
  const arquivo = inputFoto.files[0];

  if (!arquivo) {
    return;
  }

  const img = new Image();

  img.onload = function () {
    guardarImagem(img, img.naturalWidth, img.naturalHeight);

    URL.revokeObjectURL(img.src);

    mostrarAviso("📸 Foto salva na galeria!");
  };

  img.onerror = function () {
    mostrarAviso("Não foi possível carregar essa imagem.");

    URL.revokeObjectURL(img.src);
  };

  img.src = URL.createObjectURL(arquivo);

  // Permite selecionar a mesma foto novamente
  inputFoto.value = "";
});

// ---------- Mostrar galeria, contador e excluir fotos ----------

function mostrarGaleria() {
  galeria.innerHTML = "";

  // Atualiza o contador de fotografias
  const quantidade = fotos.length;
  tituloGaleria.textContent = `Galeria (${quantidade})`;

  if (fotos.length === 0) {
    galeria.innerHTML = '<p class="vazio">Nenhuma foto ainda.</p>';
    return;
  }

  // Percorre todas as fotos da galeria
  fotos.forEach((foto, indice) => {
    const div = document.createElement("div");
    div.className = "foto";

    const imagem = document.createElement("img");
    imagem.src = foto.imagem;
    imagem.alt = "Foto do meu café";

    const legenda = document.createElement("small");

    // Compatibilidade com fotografias antigas
    legenda.textContent = foto.legenda || foto.data || "Foto sem legenda";

    // Cria o botão de excluir
    const botaoExcluir = document.createElement("button");
    botaoExcluir.textContent = "Excluir foto";
    botaoExcluir.className = "btn-excluir-foto";

    // Exclui somente a fotografia selecionada
    botaoExcluir.addEventListener("click", function () {
      const confirmar = confirm("Tem certeza que deseja excluir esta foto?");

      if (confirmar) {
        fotos.splice(indice, 1);

        salvarFotos();
        mostrarGaleria();

        mostrarAviso("Foto excluída com sucesso!");
      }
    });

    div.appendChild(imagem);
    div.appendChild(legenda);
    div.appendChild(botaoExcluir);

    galeria.appendChild(div);
  });
}

// ---------- Início ----------

mostrarGaleria();
