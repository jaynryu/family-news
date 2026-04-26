const { useState, useEffect, useRef, useMemo } = React;

// ---------- Tweaks defaults (persisted) ----------
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "bodyFont": "Dongle",
  "skyTone": "#cfe6ff",
  "orangeTone": "#ff6b35",
  "showWashi": true,
  "rotation": 1,
  "paperGrain": true
}/*EDITMODE-END*/;

const FONT_STACKS = {
  "Dongle": "'Dongle', 'Gowun Dodum', sans-serif",
  "Gowun Dodum": "'Gowun Dodum', 'Dongle', sans-serif",
  "Nanum Pen": "'Nanum Pen Script', 'Dongle', cursive",
  "Caveat": "'Caveat', 'Dongle', cursive"
};

// ---------- Seed data ----------
const FAMILY = [
  { id: "dad",    name: "아빠",  en: "Dad",    color: "#3a7bd5", emoji: "👨" },
  { id: "mom",    name: "엄마",  en: "Mom",    color: "#ff6b35", emoji: "👩" },
  { id: "oppa",   name: "오빠",  en: "Brother", color: "#2bb673", emoji: "🧑" },
  { id: "me",     name: "나",    en: "Me",     color: "#e84393", emoji: "👧" },
];

const PHOTO_PALETTE = ["#ffd6a5","#caffbf","#a0c4ff","#ffadad","#bdb2ff","#ffc6ff","#9bf6ff","#fdffb6"];

const SEED_POSTS = [
  {
    id: 1, author: "mom", date: "2026-04-22", time: "오후 7:14",
    title: "오빠가 드디어 떡볶이를 만들었다!",
    body: "Brother finally cooked dinner for us — 떡볶이 was decent (8/10). 다음엔 김밥에 도전한대요. 다들 박수 👏",
    photos: [{c:"#ffd6a5", label:"떡볶이"}, {c:"#caffbf", label:"chef"}],
    likes: 14, liked: false, tag: "DAILY",
    comments: [
      { who:"dad",  text:"양념이 살짝 매웠지만 합격" },
      { who:"me",   text:"내가 설거지 다 함 ㅠㅠ" }
    ]
  },
  {
    id: 2, author: "me", date: "2026-04-19", time: "오후 3:02",
    title: "Saturday park run 🌸",
    body: "한강 갔다왔어요. 벚꽃 거의 끝물이었지만 사진은 잘 나옴. 아빠 카메라 좋다 진짜.",
    photos: [{c:"#a0c4ff", label:"한강"},{c:"#ffadad", label:"cherry blossom"},{c:"#bdb2ff", label:"selfie"}],
    likes: 22, liked: true, tag: "TRIP",
    comments: [
      { who:"mom",  text:"아빠 사진 실력 점점 느네" },
      { who:"oppa", text:"나만 빼고 갔냐" }
    ]
  },
  {
    id: 3, author: "dad", date: "2026-04-15", time: "오전 9:30",
    title: "엄마 생신 D-7 작전회의",
    body: "Mom's birthday is next week. 케이크 담당 = 나, 선물 담당 = 오빠+동생. 엄마 이 글 보면 안 됨 🤫",
    photos: [{c:"#ffc6ff", label:"cake plan"}],
    likes: 9, liked: false, tag: "PLAN",
    comments: [
      { who:"oppa", text:"예산 얼마?" },
      { who:"me",   text:"엄마 보고 있을 듯ㅋㅋㅋ" },
      { who:"mom",  text:"보고 있다" }
    ]
  },
  {
    id: 4, author: "oppa", date: "2026-04-10", time: "오후 11:45",
    title: "기숙사 룸메랑 라면 파티",
    body: "Late-night ramen with the roommates. 엄마 김치 한 통 다 비웠음. 다음 주에 또 보내주실 수 있나요…?",
    photos: [{c:"#9bf6ff", label:"ramen"},{c:"#fdffb6", label:"kimchi"}],
    likes: 17, liked: false, tag: "DORM",
    comments: [
      { who:"mom", text:"보낼게" },
      { who:"dad", text:"공부는?" }
    ]
  },
  {
    id: 5, author: "mom", date: "2026-04-04", time: "오전 8:10",
    title: "텃밭 첫 수확 🍅",
    body: "베란다 토마토 6개 수확. 작년보다 잘 키움. 아빠는 자기가 물 줘서 그렇다고 우김.",
    photos: [{c:"#ffadad", label:"tomato"},{c:"#caffbf", label:"basil"}],
    likes: 11, liked: true, tag: "HOME",
    comments: [
      { who:"dad", text:"내 공이 맞다" }
    ]
  },
];

// ---------- Utilities ----------
function getMember(id) { return FAMILY.find(m => m.id === id) || FAMILY[0]; }

function PaperGrain({ on }) {
  if (!on) return null;
  return (
    <div aria-hidden="true" style={{
      position:"fixed", inset:0, pointerEvents:"none", zIndex:1, opacity:0.35,
      backgroundImage:"url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/><feColorMatrix values='0 0 0 0 0.05 0 0 0 0 0.1 0 0 0 0 0.18 0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.55'/></svg>\")",
      mixBlendMode:"multiply"
    }} />
  );
}

function Washi({ color="#ffd166", w=120, rot=-6, style={} }) {
  return (
    <div style={{
      width: w, height: 22, background: color,
      transform: `rotate(${rot}deg)`,
      boxShadow:"0 2px 4px rgba(0,0,0,0.12)",
      backgroundImage:"repeating-linear-gradient(45deg, rgba(255,255,255,0.18) 0 6px, transparent 6px 12px)",
      ...style
    }} />
  );
}

// ---------- Photo placeholder ----------
function PhotoPlaceholder({ c, label, w="100%", h=160, rot=0, onClick }) {
  return (
    <button onClick={onClick} style={{
      all:"unset", cursor:"zoom-in", display:"block",
      width:w, height:h, position:"relative",
      background: `linear-gradient(135deg, ${c} 0%, ${c}cc 100%)`,
      boxShadow:"0 6px 14px rgba(20,40,90,0.18), inset 0 0 0 6px #fffdf6",
      transform:`rotate(${rot}deg)`,
      transition:"transform .25s ease",
    }}
    onMouseEnter={e => e.currentTarget.style.transform = `rotate(${rot}deg) scale(1.03)`}
    onMouseLeave={e => e.currentTarget.style.transform = `rotate(${rot}deg) scale(1)`}
    >
      <div style={{
        position:"absolute", inset:6,
        backgroundImage:`repeating-linear-gradient(45deg, rgba(255,255,255,0.25) 0 8px, transparent 8px 18px)`,
        mixBlendMode:"overlay"
      }} />
      <div style={{
        position:"absolute", left:10, bottom:8,
        fontFamily:"'Courier Prime', monospace", fontSize:11, letterSpacing:1,
        color:"#1a1a1a", background:"rgba(255,253,246,0.85)", padding:"2px 6px",
        textTransform:"uppercase"
      }}>{label}</div>
    </button>
  );
}

// ---------- Masthead ----------
function Masthead({ orange }) {
  const today = "토요일, 2026년 4월 26일 · VOL. IV · ISSUE 17";
  return (
    <header style={{
      position:"relative",
      padding:"32px 24px 28px",
      margin:"24px auto 40px",
      maxWidth: 1200,
      border:`6px solid ${orange}`,
      outline:`2px solid #1a1a1a`,
      outlineOffset:"6px",
      background:"#fffaf0",
      boxShadow:"0 18px 40px rgba(20,40,90,0.18)",
    }}>
      {/* corner stamps */}
      <div style={{position:"absolute", top:-18, left:24, background:orange, color:"#fffaf0",
        padding:"4px 14px", fontFamily:"'Bebas Neue', 'Anton', sans-serif", letterSpacing:3,
        fontSize:18, transform:"rotate(-2deg)"}}>SINCE 2020</div>
      <div style={{position:"absolute", top:-18, right:24, background:"#1a1a1a", color:"#fffaf0",
        padding:"4px 14px", fontFamily:"'Bebas Neue', 'Anton', sans-serif", letterSpacing:3,
        fontSize:18, transform:"rotate(2deg)"}}>FREE · 무료</div>

      <Washi color="#ffd166" w={160} rot={-8} style={{position:"absolute", top:-12, left:"38%"}} />
      <Washi color="#90e0ef" w={120} rot={6} style={{position:"absolute", bottom:-10, right:"30%"}} />

      <div style={{
        textAlign:"center", fontFamily:"'Courier Prime', monospace",
        fontSize:13, letterSpacing:3, color:"#3a4a6b",
        borderBottom:"2px dashed #3a4a6b", paddingBottom:10, marginBottom:14
      }}>
        {today.toUpperCase()}
      </div>

      <h1 style={{
        margin:0, textAlign:"center",
        fontFamily:"'Anton','Bebas Neue', sans-serif",
        fontSize:"clamp(72px, 13vw, 184px)",
        lineHeight:0.85,
        color: orange,
        letterSpacing:"-2px",
        WebkitTextStroke:`2px #1a1a1a`,
        textShadow:`6px 6px 0 #1a1a1a`,
      }}>
        FAMILY <span style={{
          display:"inline-block", transform:"rotate(-3deg)",
          background:"#1a1a1a", color:"#fffaf0",
          padding:"0 18px", marginLeft:8,
          WebkitTextStroke:"0",
          textShadow:"none"
        }}>NEWS</span>
      </h1>

      <div style={{
        marginTop:18, display:"flex", justifyContent:"space-between",
        alignItems:"baseline", flexWrap:"wrap", gap:10,
        borderTop:"4px double #1a1a1a", paddingTop:12,
        fontFamily:"'Playfair Display', serif",
      }}>
        <div style={{fontSize:22, fontStyle:"italic", color:"#1a1a1a"}}>
          “All the news that's fit to fridge.”
        </div>
        <div style={{fontFamily:"'Courier Prime',monospace", fontSize:13, letterSpacing:2, color:"#3a4a6b"}}>
          KIM HOUSEHOLD · SEOUL BUREAU · ₩0
        </div>
      </div>
    </header>
  );
}

// ---------- Family strip ----------
function FamilyStrip({ activeFilter, setFilter }) {
  return (
    <section style={{maxWidth:1200, margin:"0 auto 48px", padding:"0 24px"}}>
      <SectionHeading kicker="THE STAFF" title="우리 가족" subtitle="meet the contributors" />
      <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(220px, 1fr))", gap:18, marginTop:18}}>
        <FamilyCard m={{id:"all", name:"전체", en:"All posts", color:"#1a1a1a", emoji:"📰"}} active={activeFilter==="all"} onClick={()=>setFilter("all")} idx={-1} />
        {FAMILY.map((m, i) => (
          <FamilyCard key={m.id} m={m} active={activeFilter===m.id} onClick={()=>setFilter(m.id)} idx={i} />
        ))}
      </div>
    </section>
  );
}

function FamilyCard({ m, active, onClick, idx }) {
  const rot = [-1.5, 1, -0.8, 1.2, -0.4][idx+1] || 0;
  return (
    <button onClick={onClick} style={{
      all:"unset", cursor:"pointer",
      background:"#fffaf0",
      border:`3px solid #1a1a1a`,
      padding:"16px 18px",
      transform:`rotate(${rot}deg)`,
      boxShadow: active ? `8px 8px 0 ${m.color}` : "4px 4px 0 #1a1a1a",
      transition:"all .2s ease",
      position:"relative",
      outline: active ? `3px solid ${m.color}` : "none",
      outlineOffset:"4px"
    }}
    onMouseEnter={e => e.currentTarget.style.transform = `rotate(${rot}deg) translate(-2px,-2px)`}
    onMouseLeave={e => e.currentTarget.style.transform = `rotate(${rot}deg)`}
    >
      <div style={{display:"flex", alignItems:"center", gap:12}}>
        <div style={{
          width:54, height:54, background:m.color, borderRadius:"50%",
          display:"grid", placeItems:"center", fontSize:28,
          border:"2px solid #1a1a1a", flexShrink:0
        }}>{m.emoji}</div>
        <div>
          <div style={{fontFamily:"'Anton',sans-serif", fontSize:32, lineHeight:1, letterSpacing:1, color:"#1a1a1a"}}>{m.name}</div>
          <div style={{fontFamily:"'Courier Prime',monospace", fontSize:11, letterSpacing:2, color:"#3a4a6b", textTransform:"uppercase"}}>{m.en}</div>
        </div>
      </div>
    </button>
  );
}

// ---------- Section heading ----------
function SectionHeading({ kicker, title, subtitle }) {
  return (
    <div style={{borderBottom:"4px double #1a1a1a", paddingBottom:10, marginBottom:8}}>
      <div style={{fontFamily:"'Courier Prime',monospace", fontSize:12, letterSpacing:4, color:"#3a4a6b"}}>
        ▸ {kicker}
      </div>
      <div style={{display:"flex", alignItems:"baseline", gap:14, flexWrap:"wrap"}}>
        <h2 style={{margin:0, fontFamily:"'Anton', 'Bebas Neue', sans-serif", fontSize:56, letterSpacing:1, color:"#1a1a1a"}}>{title}</h2>
        <div style={{fontFamily:"'Caveat', cursive", fontSize:28, color:"#3a7bd5"}}>{subtitle}</div>
      </div>
    </div>
  );
}

// ---------- Photo Gallery / Lightbox ----------
function PhotoGallery({ onOpen }) {
  const photos = useMemo(() => {
    const all = [];
    SEED_POSTS.forEach(p => p.photos.forEach((ph, i) => all.push({...ph, postId:p.id, idx:i, author:p.author, title:p.title})));
    return all;
  }, []);

  return (
    <section style={{maxWidth:1200, margin:"0 auto 56px", padding:"0 24px"}}>
      <SectionHeading kicker="PHOTO DESK" title="이번 주 사진" subtitle="snapshots from the kim family" />
      <div style={{
        marginTop:24,
        display:"grid",
        gridTemplateColumns:"repeat(12, 1fr)",
        gridAutoRows:"110px",
        gap:14
      }}>
        {photos.map((p, i) => {
          const spans = [
            {c:"span 5", r:"span 2"},
            {c:"span 4", r:"span 2"},
            {c:"span 3", r:"span 2"},
            {c:"span 4", r:"span 2"},
            {c:"span 4", r:"span 2"},
            {c:"span 4", r:"span 2"},
            {c:"span 5", r:"span 2"},
            {c:"span 3", r:"span 2"},
            {c:"span 4", r:"span 2"},
            {c:"span 4", r:"span 2"},
          ];
          const span = spans[i % spans.length];
          const rot = ((i * 13) % 5 - 2) * 0.6;
          return (
            <div key={i} style={{gridColumn:span.c, gridRow:span.r, position:"relative"}}>
              <PhotoPlaceholder c={p.c} label={p.label} h="100%" rot={rot} onClick={()=>onOpen(i, photos)} />
              {i % 3 === 0 && <Washi color="#ffd166" w={70} rot={-12} style={{position:"absolute", top:-8, left:14, zIndex:2}} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Lightbox({ photo, onClose, onPrev, onNext }) {
  useEffect(() => {
    function k(e) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNext();
      if (e.key === "ArrowLeft") onPrev();
    }
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose, onNext, onPrev]);

  if (!photo) return null;
  const m = getMember(photo.author);
  return (
    <div onClick={onClose} style={{
      position:"fixed", inset:0, background:"rgba(10,20,40,0.85)",
      display:"grid", placeItems:"center", zIndex:1000, padding:24,
      backdropFilter:"blur(6px)"
    }}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"#fffaf0", padding:20, maxWidth:880, width:"100%",
        border:"6px solid #1a1a1a", boxShadow:"12px 12px 0 #ff6b35", position:"relative"
      }}>
        <Washi color="#90e0ef" w={140} rot={-6} style={{position:"absolute", top:-14, left:40}} />
        <PhotoPlaceholder c={photo.c} label={photo.label} h={460} />
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:14, fontFamily:"'Courier Prime',monospace"}}>
          <div style={{fontSize:14, letterSpacing:2, color:"#3a4a6b"}}>
            <span style={{background:m.color, color:"#fffaf0", padding:"2px 10px", marginRight:8}}>{m.name.toUpperCase()}</span>
            {photo.title}
          </div>
          <div style={{display:"flex", gap:8}}>
            <LBBtn onClick={onPrev}>← PREV</LBBtn>
            <LBBtn onClick={onNext}>NEXT →</LBBtn>
            <LBBtn onClick={onClose} dark>CLOSE ✕</LBBtn>
          </div>
        </div>
      </div>
    </div>
  );
}
function LBBtn({ children, onClick, dark }) {
  return <button onClick={onClick} style={{
    fontFamily:"'Courier Prime',monospace", fontSize:12, letterSpacing:2,
    background: dark ? "#1a1a1a" : "#fffaf0", color: dark ? "#fffaf0" : "#1a1a1a",
    border:"2px solid #1a1a1a", padding:"6px 12px", cursor:"pointer"
  }}>{children}</button>;
}

// ---------- Posts / Timeline ----------
function PostCard({ post, onLike, onComment, idx }) {
  const m = getMember(post.author);
  const [draft, setDraft] = useState("");
  const [showAll, setShowAll] = useState(false);
  const rot = [(-0.6),(0.4),(-0.3),(0.5),(-0.4)][idx % 5];

  return (
    <article style={{
      background:"#fffaf0",
      border:"3px solid #1a1a1a",
      padding:"22px 24px 18px",
      transform:`rotate(${rot}deg)`,
      boxShadow:`8px 8px 0 ${m.color}`,
      position:"relative",
      marginBottom:36,
    }}>
      <Washi color={m.color} w={120} rot={-5} style={{position:"absolute", top:-11, left:24, zIndex:2, opacity:0.85}} />

      {/* header */}
      <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", borderBottom:"2px dashed #1a1a1a", paddingBottom:10, marginBottom:14}}>
        <div style={{display:"flex", alignItems:"center", gap:12}}>
          <div style={{width:42, height:42, background:m.color, border:"2px solid #1a1a1a", borderRadius:"50%", display:"grid", placeItems:"center", fontSize:22}}>{m.emoji}</div>
          <div>
            <div style={{fontFamily:"'Anton',sans-serif", fontSize:24, lineHeight:1, color:"#1a1a1a", letterSpacing:1}}>{m.name.toUpperCase()} <span style={{color:m.color}}>·</span> <span style={{fontSize:18, color:"#3a4a6b"}}>{m.en}</span></div>
            <div style={{fontFamily:"'Courier Prime',monospace", fontSize:11, letterSpacing:2, color:"#3a4a6b", marginTop:2}}>{post.date} · {post.time}</div>
          </div>
        </div>
        <div style={{
          fontFamily:"'Bebas Neue',sans-serif", fontSize:14, letterSpacing:3,
          background:"#1a1a1a", color:"#fffaf0", padding:"4px 10px"
        }}>#{post.tag}</div>
      </div>

      {/* title + body */}
      <h3 style={{margin:"0 0 8px", fontFamily:"'Playfair Display', serif", fontSize:34, lineHeight:1.1, color:"#1a1a1a"}}>{post.title}</h3>
      <p style={{margin:"0 0 14px", fontFamily:FONT_STACKS["Gowun Dodum"], fontSize:18, lineHeight:1.6, color:"#1a1a1a"}}>{post.body}</p>

      {/* photos */}
      {post.photos.length > 0 && (
        <div style={{
          display:"grid",
          gridTemplateColumns: post.photos.length === 1 ? "1fr" : `repeat(${Math.min(post.photos.length, 3)}, 1fr)`,
          gap:12, marginBottom:14
        }}>
          {post.photos.map((p, i) => (
            <PhotoPlaceholder key={i} c={p.c} label={p.label} h={post.photos.length === 1 ? 260 : 180} rot={(i%2===0 ? -0.5 : 0.5)} onClick={()=>{}} />
          ))}
        </div>
      )}

      {/* actions */}
      <div style={{display:"flex", alignItems:"center", gap:14, borderTop:"2px solid #1a1a1a", paddingTop:12, flexWrap:"wrap"}}>
        <button onClick={()=>onLike(post.id)} style={{
          all:"unset", cursor:"pointer", display:"flex", alignItems:"center", gap:8,
          fontFamily:"'Anton',sans-serif", fontSize:22, color: post.liked ? "#ff6b35" : "#1a1a1a",
          padding:"4px 10px", border:"2px solid #1a1a1a",
          background: post.liked ? "#fff3e6" : "#fffaf0",
          transition:"all .15s ease"
        }}>
          <span style={{fontSize:22, transform: post.liked ? "scale(1.2)" : "scale(1)", transition:"transform .2s"}}>♥</span>
          <span>{post.likes}</span>
          <span style={{fontFamily:"'Courier Prime',monospace", fontSize:11, letterSpacing:2}}>LIKES</span>
        </button>
        <div style={{fontFamily:"'Anton',sans-serif", fontSize:22, color:"#1a1a1a"}}>
          💬 {post.comments.length} <span style={{fontFamily:"'Courier Prime',monospace", fontSize:11, letterSpacing:2}}>COMMENTS</span>
        </div>
      </div>

      {/* comments */}
      <div style={{marginTop:14, paddingTop:12, borderTop:"1px dashed #1a1a1a"}}>
        {(showAll ? post.comments : post.comments.slice(0,2)).map((c, i) => {
          const cm = getMember(c.who);
          return (
            <div key={i} style={{display:"flex", gap:10, marginBottom:8, alignItems:"flex-start"}}>
              <div style={{
                width:28, height:28, background:cm.color, border:"2px solid #1a1a1a",
                borderRadius:"50%", display:"grid", placeItems:"center", fontSize:14, flexShrink:0
              }}>{cm.emoji}</div>
              <div style={{
                background:"#f4ecd8", border:"2px solid #1a1a1a", padding:"6px 12px",
                fontFamily:FONT_STACKS["Gowun Dodum"], fontSize:16, color:"#1a1a1a", flex:1
              }}>
                <strong style={{color:cm.color, marginRight:6}}>{cm.name}</strong>{c.text}
              </div>
            </div>
          );
        })}
        {post.comments.length > 2 && (
          <button onClick={()=>setShowAll(s=>!s)} style={{
            all:"unset", cursor:"pointer",
            fontFamily:"'Courier Prime',monospace", fontSize:12, letterSpacing:2,
            color:"#3a4a6b", marginBottom:10, marginLeft:38
          }}>{showAll ? "▲ 댓글 접기" : `▼ 댓글 ${post.comments.length - 2}개 더 보기`}</button>
        )}

        {/* comment composer */}
        <form onSubmit={e => { e.preventDefault(); if (draft.trim()) { onComment(post.id, draft); setDraft(""); } }}
              style={{display:"flex", gap:8, marginTop:8}}>
          <input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="댓글 남기기 · leave a comment"
            style={{
              flex:1, border:"2px solid #1a1a1a", padding:"8px 12px",
              fontFamily:FONT_STACKS["Gowun Dodum"], fontSize:16, background:"#fffaf0", outline:"none"
            }}/>
          <button type="submit" style={{
            border:"2px solid #1a1a1a", background:"#1a1a1a", color:"#fffaf0",
            fontFamily:"'Anton',sans-serif", fontSize:18, letterSpacing:2, padding:"6px 16px", cursor:"pointer"
          }}>POST</button>
        </form>
      </div>
    </article>
  );
}

function Timeline({ posts, onLike, onComment, filter }) {
  const filtered = filter === "all" ? posts : posts.filter(p => p.author === filter);
  return (
    <section style={{maxWidth:920, margin:"0 auto 56px", padding:"0 24px"}}>
      <SectionHeading kicker="TIMELINE" title="최근 소식" subtitle="latest from the family desk" />
      <div style={{marginTop:28, position:"relative"}}>
        {/* vertical thread */}
        <div style={{position:"absolute", left:-12, top:0, bottom:0, width:4, background:"repeating-linear-gradient(180deg,#1a1a1a 0 8px,transparent 8px 14px)", display:"none"}} />
        {filtered.length === 0 && (
          <div style={{textAlign:"center", padding:60, fontFamily:"'Caveat',cursive", fontSize:32, color:"#3a4a6b"}}>
            아직 글이 없어요 · no posts yet
          </div>
        )}
        {filtered.map((p, i) => <PostCard key={p.id} post={p} onLike={onLike} onComment={onComment} idx={i} />)}
      </div>
    </section>
  );
}

// ---------- Composer ----------
function Composer({ onSubmit }) {
  const [author, setAuthor] = useState("me");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState("DAILY");
  const [photos, setPhotos] = useState([]);

  function addPhoto() {
    const c = PHOTO_PALETTE[Math.floor(Math.random()*PHOTO_PALETTE.length)];
    const labels = ["new pic","snap","photo","moment","today"];
    setPhotos(ps => [...ps, { c, label: labels[ps.length % labels.length] }]);
  }

  function submit(e) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const now = new Date();
    const date = `2026-04-${String(now.getDate()).padStart(2,"0")}`;
    onSubmit({
      id: Date.now(), author, date, time:"방금",
      title, body, tag, photos, likes:0, liked:false, comments:[]
    });
    setTitle(""); setBody(""); setPhotos([]); setTag("DAILY");
  }

  const m = getMember(author);

  return (
    <section style={{maxWidth:920, margin:"0 auto 80px", padding:"0 24px"}}>
      <SectionHeading kicker="WRITE-IN" title="새 소식 올리기" subtitle="add to the front page" />
      <form onSubmit={submit} style={{
        marginTop:24, background:"#fffaf0", border:`4px solid #1a1a1a`,
        padding:24, position:"relative", boxShadow:`10px 10px 0 ${m.color}`
      }}>
        <Washi color="#ffd166" w={140} rot={-4} style={{position:"absolute", top:-12, left:30}} />
        <Washi color="#90e0ef" w={100} rot={6} style={{position:"absolute", top:-10, right:40}} />

        {/* author selector */}
        <div style={{display:"flex", gap:8, flexWrap:"wrap", marginBottom:14}}>
          <span style={{fontFamily:"'Courier Prime',monospace", fontSize:12, letterSpacing:2, color:"#3a4a6b", alignSelf:"center", marginRight:6}}>BYLINE:</span>
          {FAMILY.map(f => (
            <button key={f.id} type="button" onClick={()=>setAuthor(f.id)} style={{
              fontFamily:"'Anton',sans-serif", fontSize:18, letterSpacing:1,
              border:"2px solid #1a1a1a", padding:"4px 12px", cursor:"pointer",
              background: author===f.id ? f.color : "#fffaf0",
              color: author===f.id ? "#fffaf0" : "#1a1a1a"
            }}>{f.emoji} {f.name}</button>
          ))}
        </div>

        {/* tag */}
        <div style={{display:"flex", gap:8, flexWrap:"wrap", marginBottom:14}}>
          <span style={{fontFamily:"'Courier Prime',monospace", fontSize:12, letterSpacing:2, color:"#3a4a6b", alignSelf:"center", marginRight:6}}>SECTION:</span>
          {["DAILY","TRIP","HOME","PLAN","DORM","FOOD"].map(t => (
            <button key={t} type="button" onClick={()=>setTag(t)} style={{
              fontFamily:"'Bebas Neue',sans-serif", fontSize:13, letterSpacing:3,
              border:"2px solid #1a1a1a", padding:"3px 10px", cursor:"pointer",
              background: tag===t ? "#1a1a1a" : "#fffaf0",
              color: tag===t ? "#fffaf0" : "#1a1a1a"
            }}>#{t}</button>
          ))}
        </div>

        <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="헤드라인 · headline"
          style={{
            width:"100%", border:"none", borderBottom:"3px solid #1a1a1a",
            fontFamily:"'Playfair Display',serif", fontSize:30, padding:"6px 0",
            background:"transparent", outline:"none", marginBottom:12
          }}/>
        <textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="오늘 무슨 일이 있었나요? · what happened today?"
          rows={4}
          style={{
            width:"100%", border:"2px dashed #1a1a1a", padding:12,
            fontFamily:FONT_STACKS["Gowun Dodum"], fontSize:18, background:"#fffdf6",
            outline:"none", resize:"vertical", marginBottom:14
          }}/>

        {photos.length > 0 && (
          <div style={{display:"grid", gridTemplateColumns:`repeat(${Math.min(photos.length,4)}, 1fr)`, gap:10, marginBottom:14}}>
            {photos.map((p, i) => <PhotoPlaceholder key={i} c={p.c} label={p.label} h={120} />)}
          </div>
        )}

        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10}}>
          <button type="button" onClick={addPhoto} style={{
            fontFamily:"'Anton',sans-serif", fontSize:18, letterSpacing:2,
            border:"2px solid #1a1a1a", background:"#fffaf0", padding:"6px 14px", cursor:"pointer"
          }}>📷 사진 추가 · ADD PHOTO</button>
          <button type="submit" style={{
            fontFamily:"'Anton',sans-serif", fontSize:24, letterSpacing:3,
            border:"3px solid #1a1a1a", background:"#ff6b35", color:"#fffaf0",
            padding:"8px 24px", cursor:"pointer", boxShadow:"4px 4px 0 #1a1a1a"
          }}>발행하기 · PUBLISH</button>
        </div>
      </form>
    </section>
  );
}

// ---------- Footer ----------
function Footer() {
  return (
    <footer style={{
      borderTop:"6px double #1a1a1a", padding:"32px 24px", textAlign:"center",
      fontFamily:"'Courier Prime',monospace", fontSize:13, letterSpacing:2, color:"#1a1a1a",
      background:"#fffaf0", marginTop:40
    }}>
      ★ ★ ★ &nbsp;&nbsp; KIM FAMILY NEWS &nbsp;·&nbsp; PUBLISHED WITH LOVE FROM THE LIVING ROOM &nbsp;·&nbsp; SEOUL &nbsp;&nbsp; ★ ★ ★
      <div style={{marginTop:8, fontFamily:"'Caveat',cursive", fontSize:24, color:"#3a4a6b"}}>
        가족이라서 다행이야 ♥
      </div>
    </footer>
  );
}

// ---------- Hero scroll cue ----------
function ScrollCue() {
  return (
    <div style={{textAlign:"center", margin:"-16px 0 32px"}}>
      <div style={{fontFamily:"'Caveat',cursive", fontSize:28, color:"#3a7bd5"}}>scroll for the latest ↓</div>
    </div>
  );
}

// ---------- Tweaks ----------
function FamilyTweaks({ tweaks, setTweak }) {
  return (
    <TweaksPanel title="Tweaks">
      <TweakSection title="Typography">
        <TweakSelect label="Body font" value={tweaks.bodyFont} options={Object.keys(FONT_STACKS)} onChange={v=>setTweak("bodyFont", v)} />
      </TweakSection>
      <TweakSection title="Color">
        <TweakColor label="Sky tone" value={tweaks.skyTone} onChange={v=>setTweak("skyTone", v)} />
        <TweakColor label="Orange masthead" value={tweaks.orangeTone} onChange={v=>setTweak("orangeTone", v)} />
      </TweakSection>
      <TweakSection title="Scrapbook">
        <TweakToggle label="Washi tape" value={tweaks.showWashi} onChange={v=>setTweak("showWashi", v)} />
        <TweakToggle label="Paper grain" value={tweaks.paperGrain} onChange={v=>setTweak("paperGrain", v)} />
        <TweakSlider label="Card rotation" min={0} max={2} step={0.1} value={tweaks.rotation} onChange={v=>setTweak("rotation", v)} />
      </TweakSection>
    </TweaksPanel>
  );
}

// ---------- App ----------
function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [posts, setPosts] = useState(SEED_POSTS);
  const [filter, setFilter] = useState("all");
  const [lightbox, setLightbox] = useState(null);

  const handleLike = (id) => setPosts(ps => ps.map(p => p.id===id ? {...p, liked:!p.liked, likes: p.likes + (p.liked ? -1 : 1)} : p));
  const handleComment = (id, text) => setPosts(ps => ps.map(p => p.id===id ? {...p, comments:[...p.comments, {who:"me", text}]} : p));
  const handleSubmit = (post) => setPosts(ps => [post, ...ps]);

  const openLightbox = (idx, allPhotos) => setLightbox({ idx, all: allPhotos });
  const lbPhoto = lightbox ? lightbox.all[lightbox.idx] : null;
  const next = () => setLightbox(lb => lb && ({...lb, idx: (lb.idx+1) % lb.all.length}));
  const prev = () => setLightbox(lb => lb && ({...lb, idx: (lb.idx-1+lb.all.length) % lb.all.length}));

  // dynamic CSS vars
  useEffect(() => {
    document.documentElement.style.setProperty("--sky", tweaks.skyTone);
    document.documentElement.style.setProperty("--orange", tweaks.orangeTone);
    document.documentElement.style.setProperty("--body-font", FONT_STACKS[tweaks.bodyFont] || FONT_STACKS["Dongle"]);
  }, [tweaks]);

  // override card rotations live (we read current rotation factor from CSS var)
  const rotationFactor = tweaks.rotation;

  return (
    <div style={{
      minHeight:"100vh",
      background: `
        radial-gradient(circle at 20% 0%, #e8f4ff 0%, transparent 50%),
        radial-gradient(circle at 80% 100%, #b8dcff 0%, transparent 50%),
        ${tweaks.skyTone}
      `,
      fontFamily: FONT_STACKS[tweaks.bodyFont] || FONT_STACKS["Dongle"],
      position:"relative",
      paddingTop:8,
      "--rotFactor": rotationFactor
    }}>
      <PaperGrain on={tweaks.paperGrain} />
      <div style={{position:"relative", zIndex:2}}>
        <Masthead orange={tweaks.orangeTone} />
        <ScrollCue />
        <FamilyStrip activeFilter={filter} setFilter={setFilter} />
        <PhotoGallery onOpen={openLightbox} />
        <Timeline posts={posts} onLike={handleLike} onComment={handleComment} filter={filter} />
        <Composer onSubmit={handleSubmit} />
        <Footer />
      </div>
      <Lightbox photo={lbPhoto} onClose={()=>setLightbox(null)} onNext={next} onPrev={prev} />
      <FamilyTweaks tweaks={tweaks} setTweak={setTweak} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
