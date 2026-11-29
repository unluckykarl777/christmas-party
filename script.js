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
const editPasswordInput = document.querySelector("#edit-password");
const companionCountInput = document.querySelector("#companion-count");
const editCompanionCountInput = document.querySelector("#edit-companion-count");
const editDialog = document.querySelector("#edit-dialog");
const editForm = document.querySelector("#edit-form");
const editClose = document.querySelector("#edit-close");
const editNameInput = document.querySelector("#edit-name");
const editWorkplaceInput = document.querySelector("#edit-workplace");
const editWorkplaceField = document.querySelector("#edit-workplace-field");
const editCurrentPasswordInput = document.querySelector("#edit-current-password");
const editMessage = document.querySelector("#edit-message");
let editingParticipant = null;
const deleteDialog = document.querySelector("#delete-dialog");
const deleteForm = document.querySelector("#delete-form");
const deleteClose = document.querySelector("#delete-close");
const deleteDescription = document.querySelector("#delete-description");
const deletePasswordInput = document.querySelector("#delete-password");
const deleteMessage = document.querySelector("#delete-message");
let deletingParticipant = null;
let currentParticipants = [];

function getCategory() {
  return document.querySelector('input[name="category"]:checked').value;
}

async function hashPassword(password) {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function getEditCategory() {
  return document.querySelector('input[name="editCategory"]:checked')?.value;
}

document.querySelectorAll('input[name="editCategory"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    editWorkplaceField.hidden = getEditCategory() !== "other";
  });
});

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
    .select("id,name,category,workplace,edit_password_hash,companion_count")
    .order("created_at", { ascending: false });

  if (error) {
    message.textContent = "참가자 목록을 불러오지 못했어요.";
    return;
  }

  currentParticipants = data ?? [];
  renderParticipants(currentParticipants);
}

function renderParticipants(participants) {
  const partySize = (participant) => 1 + (participant.companion_count || 0);
  const counts = {
    artist: participants.filter((item) => item.category === "artist").reduce((sum, item) => sum + partySize(item), 0),
    model: participants.filter((item) => item.category === "model").reduce((sum, item) => sum + partySize(item), 0),
    other: participants.filter((item) => item.category === "other").reduce((sum, item) => sum + partySize(item), 0),
  };
  const totalPartySize = participants.reduce((sum, item) => sum + partySize(item), 0);

  document.querySelector("#total-count").textContent = `${totalPartySize}명`;
  document.querySelector("#artist-count").textContent = counts.artist;
  document.querySelector("#model-count").textContent = counts.model;
  document.querySelector("#other-count").textContent = counts.other;
  document.querySelector("#list-count").textContent = `${totalPartySize}명`;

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
      <div class="participant-actions">
        <span class="tag ${participant.category}"></span>
        <button class="edit-button" type="button">수정</button>
        <button class="delete-button" type="button">삭제</button>
      </div>
    `;
    item.querySelector(".avatar").textContent = participant.name.slice(0, 1);
    item.querySelector(".person strong").textContent = participant.name;
    const companionCount = participant.companion_count || 0;
    item.querySelector(".person span").innerHTML = "";
    item.querySelector(".person span").append(document.createTextNode(detail));
    if (companionCount > 0) {
      const companionLabel = document.createElement("small");
      companionLabel.className = "companion-label";
      companionLabel.textContent = `동반 ${companionCount}명`;
      item.querySelector(".person span").append(companionLabel);
    }
    item.querySelector(".tag").textContent = categoryLabel;
    item.querySelector(".edit-button").addEventListener("click", () => openEditDialog(participant));
    item.querySelector(".delete-button").addEventListener("click", () => openDeleteDialog(participant));
    participantList.append(item);
  });
}

function openEditDialog(participant) {
  if (!participant.edit_password_hash) {
    editMessage.textContent = "이 참가자는 이전 등록 방식으로 비밀번호가 없습니다.";
  } else {
    editMessage.textContent = "";
  }
  editingParticipant = participant;
  editNameInput.value = participant.name;
  editWorkplaceInput.value = participant.workplace || "";
  editCompanionCountInput.value = participant.companion_count || 0;
  editCurrentPasswordInput.value = "";

  const categoryRadio = document.querySelector(
    `input[name="editCategory"][value="${participant.category}"]`,
  );
  categoryRadio.checked = true;
  editWorkplaceField.hidden = participant.category !== "other";
  editDialog.showModal();
}

editClose.addEventListener("click", () => editDialog.close());

editDialog.addEventListener("click", (event) => {
  if (event.target === editDialog) editDialog.close();
});

function openDeleteDialog(participant) {
  deletingParticipant = participant;
  deletePasswordInput.value = "";
  deleteMessage.textContent = participant.edit_password_hash
    ? ""
    : "이 참가자는 이전 등록 방식으로 비밀번호가 없습니다.";
  deleteDescription.textContent =
    `${participant.name}님의 참가 등록을 삭제합니다.`;
  deleteDialog.showModal();
}

deleteClose.addEventListener("click", () => deleteDialog.close());

deleteDialog.addEventListener("click", (event) => {
  if (event.target === deleteDialog) deleteDialog.close();
});

deleteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!deletingParticipant || !supabase) return;

  const password = deletePasswordInput.value;
  if (password.length < 4) {
    deleteMessage.textContent = "비밀번호는 4자리 이상이어야 합니다.";
    return;
  }

  const passwordHash = await hashPassword(password);
  if (passwordHash !== deletingParticipant.edit_password_hash) {
    deleteMessage.textContent = "비밀번호가 일치하지 않습니다.";
    return;
  }

  const submitButton = deleteForm.querySelector(".delete-submit");
  submitButton.disabled = true;
  submitButton.textContent = "삭제 중...";

  const { error } = await supabase
    .from("party_participants")
    .delete()
    .eq("id", deletingParticipant.id)
    .eq("edit_password_hash", passwordHash);

  if (error) {
    deleteMessage.textContent = `삭제에 실패했어요: ${error.message}`;
  } else {
    deleteDialog.close();
    await loadParticipants();
  }

  submitButton.disabled = false;
  submitButton.textContent = "삭제하기";
});

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!editingParticipant || !supabase) return;

  const name = editNameInput.value.trim();
  const category = getEditCategory();
  const workplace = editWorkplaceInput.value.trim();
  const companionCount = Number.parseInt(editCompanionCountInput.value, 10);
  const password = editCurrentPasswordInput.value;

  if (!name) {
    editMessage.textContent = "이름을 입력해주세요.";
    return;
  }
  if (password.length < 4) {
    editMessage.textContent = "비밀번호는 4자리 이상이어야 합니다.";
    return;
  }
  if (category === "other" && !workplace) {
    editMessage.textContent = "직장을 입력해주세요.";
    return;
  }
  if (!Number.isInteger(companionCount) || companionCount < 0 || companionCount > 19) {
    editMessage.textContent = "동반 인원은 0명 이상 19명 이하로 입력해주세요.";
    return;
  }
  const currentTotal = currentParticipants.reduce(
    (sum, item) => sum + 1 + (item.companion_count || 0),
    0,
  );
  const oldPartySize = 1 + (editingParticipant.companion_count || 0);
  if (currentTotal - oldPartySize + companionCount + 1 > 20) {
    editMessage.textContent = "선착순 20명을 초과할 수 없습니다.";
    return;
  }

  const passwordHash = await hashPassword(password);
  if (passwordHash !== editingParticipant.edit_password_hash) {
    editMessage.textContent = "비밀번호가 일치하지 않습니다.";
    return;
  }

  const submitButtonInDialog = editForm.querySelector(".edit-submit");
  submitButtonInDialog.disabled = true;
  submitButtonInDialog.textContent = "수정 중...";

  const { error } = await supabase
    .from("party_participants")
    .update({
      name,
      category,
      workplace: category === "other" ? workplace : null,
      companion_count: companionCount,
    })
    .eq("id", editingParticipant.id)
    .eq("edit_password_hash", passwordHash);

  if (error) {
    editMessage.textContent = `수정에 실패했어요: ${error.message}`;
  } else {
    editDialog.close();
    await loadParticipants();
  }

  submitButtonInDialog.disabled = false;
  submitButtonInDialog.textContent = "정보 수정하기";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabase) {
    message.textContent = "Supabase 환경변수 설정이 필요해요.";
    return;
  }

  const name = nameInput.value.trim();
  const workplace = workplaceInput.value.trim();
  const category = getCategory();
  const password = editPasswordInput.value;
  const companionCount = Number.parseInt(companionCountInput.value, 10);

  if (!name) {
    message.textContent = "이름을 입력해주세요.";
    return;
  }
  if (category === "other" && !workplace) {
    message.textContent = "직장을 입력해주세요.";
    return;
  }
  if (password.length < 4) {
    message.textContent = "수정 비밀번호는 4자리 이상이어야 합니다.";
    return;
  }
  if (!Number.isInteger(companionCount) || companionCount < 0 || companionCount > 19) {
    message.textContent = "동반 인원은 0명 이상 19명 이하로 입력해주세요.";
    return;
  }
  const currentTotal = currentParticipants.reduce(
    (sum, item) => sum + 1 + (item.companion_count || 0),
    0,
  );
  if (currentTotal + companionCount + 1 > 20) {
    message.textContent = "선착순 20명을 초과할 수 없습니다.";
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "등록 중...";
  message.textContent = "";

  const passwordHash = await hashPassword(password);
  const { error } = await supabase.from("party_participants").insert({
    name,
    category,
    workplace: category === "other" ? workplace : null,
    companion_count: companionCount,
    edit_password_hash: passwordHash,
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
