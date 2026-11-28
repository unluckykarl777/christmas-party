"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

type Category = "artist" | "model" | "other";

type Participant = {
  id: number;
  name: string;
  category: Category;
  workplace: string | null;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export default function Home() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("artist");
  const [workplace, setWorkplace] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const loadParticipants = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("party_participants")
      .select("id,name,category,workplace")
      .order("created_at", { ascending: false });
    if (error) {
      setMessage("참가자 목록을 불러오지 못했어요.");
      return;
    }
    setParticipants((data ?? []) as Participant[]);
  };

  useEffect(() => {
    loadParticipants();
  }, []);

  const counts = {
    artist: participants.filter((item) => item.category === "artist").length,
    model: participants.filter((item) => item.category === "model").length,
    other: participants.filter((item) => item.category === "other").length,
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) {
      setMessage("Supabase 환경변수 설정이 필요해요.");
      return;
    }
    const trimmedName = name.trim();
    const trimmedWorkplace = workplace.trim();
    if (!trimmedName) {
      setMessage("이름을 입력해주세요.");
      return;
    }
    if (category === "other" && !trimmedWorkplace) {
      setMessage("직장을 입력해주세요.");
      return;
    }
    setSubmitting(true);
    setMessage("");
    const { error } = await supabase.from("party_participants").insert({
      name: trimmedName,
      category,
      workplace: category === "other" ? trimmedWorkplace : null,
    });
    if (error) {
      setMessage("등록에 실패했어요. 테이블 설정을 확인해주세요.");
    } else {
      setName("");
      setCategory("artist");
      setWorkplace("");
      setMessage("등록이 완료됐어요!");
      await loadParticipants();
    }
    setSubmitting(false);
  };

  return (
    <main className="shell">
      <section className="hero">
        <div>
          <p className="eyebrow">PARTY RSVP</p>
          <h1>누가 오는지<br />한눈에 확인하세요</h1>
        </div>
        <div className="total">
          <strong>{participants.length}</strong>
          <span>총 참가자</span>
        </div>
      </section>

      <section className="stats" aria-label="참가자 유형별 인원">
        <article><span className="dot artist" /><p>작가</p><strong>{counts.artist}<small>명</small></strong></article>
        <article><span className="dot model" /><p>모델</p><strong>{counts.model}<small>명</small></strong></article>
        <article><span className="dot other" /><p>그 외</p><strong>{counts.other}<small>명</small></strong></article>
      </section>

      <section className="content">
        <form className="form-card" onSubmit={submit}>
          <div className="form-heading">
            <span>참가 등록</span>
            <p>기본 정보를 입력해주세요</p>
          </div>
          <label>
            이름
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="홍길동"
              autoComplete="name"
            />
          </label>
          <fieldset>
            <legend>참가 유형</legend>
            <div className="category-list">
              {([
                ["artist", "작가"],
                ["model", "모델"],
                ["other", "그 외"],
              ] as [Category, string][]).map(([value, label]) => (
                <label className="category-option" key={value}>
                  <input
                    type="radio"
                    name="category"
                    value={value}
                    checked={category === value}
                    onChange={() => setCategory(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {category === "other" && (
            <label>
              직장
              <input
                value={workplace}
                onChange={(event) => setWorkplace(event.target.value)}
                placeholder="회사 또는 소속"
              />
            </label>
          )}
          {message && <p className="message" role="status">{message}</p>}
          <button type="submit" disabled={submitting}>
            {submitting ? "등록 중..." : "참가 등록하기"}
          </button>
        </form>

        <div className="list-card">
          <div className="list-heading">
            <span>참가자 명단</span>
            <p>{participants.length}명</p>
          </div>
          {participants.length === 0 ? (
            <div className="empty">아직 등록된 참가자가 없습니다.</div>
          ) : (
            <ul>
              {participants.map((participant) => (
                <li key={participant.id}>
                  <div className="avatar">{participant.name.slice(0, 1)}</div>
                  <div className="person">
                    <strong>{participant.name}</strong>
                    <span>
                      {participant.category === "artist"
                        ? "작가"
                        : participant.category === "model"
                          ? "모델"
                          : participant.workplace || "그 외"}
                    </span>
                  </div>
                  <span className={`tag ${participant.category}`}>
                    {participant.category === "artist" ? "작가" : participant.category === "model" ? "모델" : "그 외"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
