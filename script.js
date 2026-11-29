import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null;

const form = document.querySelector("#participant-form");
const nameInput = document.querySelector("#name");
const workplaceInput = document.querySelector("#workplace");
const workplaceField = document.querySelector("#workplace-field");
const submitButton = document.querySelector("#submit-button");
const message = document.querySelector("#message");
const participantList = document.querySelector("#participant-list");
const emptyList = document.querySelector("#empty-list");

function getCategory() {
  return document.querySelector('input[name="category"]:checked').value;
}

document.querySelectorAll('input[name="category"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    workplaceField.hidden = getCategory() !== "other";
  });
});

async function loadParticipants() {
  if (!supabase) {
    message.textContent = "Supabase 환경변수 설정이 필요해요.";
    return;
  }

  const { data, error } = await supabase
    .from("party_participants")
    .select("id,name,category,workplace")
    .order("created_at", { ascending: false });

  if (error) {
    message.textContent = "참가자 목록을 불러오지 못했어요.";
    return;
  }

  renderParticipants(data ?? []);
}

function renderParticipants(participants) {
  const counts = {
    artist: participants.filter((item) => item.category === "artist").length,
    model: participants.filter((item) => item.category === "model").length,
    other: participants.filter((item) => item.category === "other").length,
  };

  document.querySelector("#total-count").textContent = `${participants.length}명`;
  document.querySelector("#artist-count").textContent = counts.artist;
  document.querySelector("#model-count").textContent = counts.model;
  document.querySelector("#other-count").textContent = counts.other;
  document.querySelector("#list-count").textContent = `${participants.length}명`;

  emptyList.hidden = participants.length > 0;
  participantList.replaceChildren();

  participants.forEach((participant) => {
    const item = document.createElement("li");
    const categoryLabel =
      participant.category === "artist"
        ? "작가"
        : participant.category === "model"
          ? "모델"
          : "그 외";
    const detail =
      participant.category === "other"
        ? participant.workplace || "그 외"
        : categoryLabel;

    item.innerHTML = `
      <div class="avatar"></div>
      <div class="person"><strong></strong><span></span></div>
      <span class="tag ${participant.category}"></span>
    `;
    item.querySelector(".avatar").textContent = participant.name.slice(0, 1);
    item.querySelector(".person strong").textContent = participant.name;
    item.querySelector(".person span").textContent = detail;
    item.querySelector(".tag").textContent = categoryLabel;
    participantList.append(item);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabase) {
    message.textContent = "Supabase 환경변수 설정이 필요해요.";
    return;
  }

  const name = nameInput.value.trim();
  const workplace = workplaceInput.value.trim();
  const category = getCategory();

  if (!name) {
    message.textContent = "이름을 입력해주세요.";
    return;
  }
  if (category === "other" && !workplace) {
    message.textContent = "직장을 입력해주세요.";
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "등록 중...";
  message.textContent = "";

  const { error } = await supabase.from("party_participants").insert({
    name,
    category,
    workplace: category === "other" ? workplace : null,
  });

  if (error) {
    console.error("Participant insert failed:", error);
    message.textContent = `등록에 실패했어요: ${error.message}`;
  } else {
    form.reset();
    workplaceField.hidden = true;
    message.textContent = "등록이 완료됐어요!";
    await loadParticipants();
  }

  submitButton.disabled = false;
  submitButton.textContent = "참가 등록하기";
});

loadParticipants();
