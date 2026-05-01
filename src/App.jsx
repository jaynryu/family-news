import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { supabase } from './lib/supabase'

// ---------- Image compression ----------
// Resizes to maxWidth and compresses to JPEG quality (0–1).
// Returns a File with the same name but .jpg extension.
function compressImage(file, maxWidth = 1280, quality = 0.75) {
  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(1, maxWidth / img.width)
      const w = Math.round(img.width * scale)
      const h = Math.round(img.height * scale)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d').drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        (blob) => {
          const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
          resolve(new File([blob], name, { type: 'image/jpeg' }))
        },
        'image/jpeg',
        quality
      )
    }
    img.src = url
  })
}

// ---------- Static data ----------
const FAMILY = [
  { id: 'dad',  name: '아빠', en: 'Dad',     color: '#3a7bd5', emoji: '👨' },
  { id: 'mom',  name: '엄마', en: 'Mom',     color: '#ff6b35', emoji: '👩' },
  { id: 'oppa', name: '오빠', en: 'Brother', color: '#2bb673', emoji: '🧑' },
  { id: 'me',   name: '나',   en: 'Me',      color: '#e84393', emoji: '👧' },
]

const TAGS = ['DAILY', 'TRIP', 'HOME', 'PLAN', 'DORM', 'FOOD']

function getMember(id) { return FAMILY.find(m => m.id === id) || FAMILY[0] }

function todayString() {
  const days = ['일', '월', '화', '수', '목', '금', '토']
  const now = new Date()
  return `${days[now.getDay()]}요일, ${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`
}

// ---------- Visual helpers ----------
function PaperGrain() {
  return (
    <div aria-hidden="true" style={{
      position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1, opacity: 0.35,
      backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/><feColorMatrix values='0 0 0 0 0.05 0 0 0 0 0.1 0 0 0 0 0.18 0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.55'/></svg>\")",
      mixBlendMode: 'multiply'
    }} />
  )
}

function Washi({ color = '#ffd166', w = 120, rot = -6, style = {} }) {
  return (
    <div style={{
      width: w, height: 22, background: color,
      transform: `rotate(${rot}deg)`,
      boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
      backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.18) 0 6px, transparent 6px 12px)',
      ...style
    }} />
  )
}

// ---------- Photo ----------
function Photo({ url, label, h = 160, rot = 0, onClick }) {
  return (
    <button onClick={onClick} style={{
      all: 'unset', cursor: onClick ? 'zoom-in' : 'default', display: 'block',
      width: '100%', height: h, position: 'relative', overflow: 'hidden',
      boxShadow: '0 6px 14px rgba(20,40,90,0.18), inset 0 0 0 6px #fffdf6',
      transform: `rotate(${rot}deg)`,
      transition: 'transform .25s ease',
      flexShrink: 0,
    }}
    onMouseEnter={e => { if (onClick) e.currentTarget.style.transform = `rotate(${rot}deg) scale(1.03)` }}
    onMouseLeave={e => { if (onClick) e.currentTarget.style.transform = `rotate(${rot}deg) scale(1)` }}
    >
      <img src={url} alt={label}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      <div style={{
        position: 'absolute', left: 10, bottom: 8,
        fontFamily: "'Courier Prime', monospace", fontSize: 11, letterSpacing: 1,
        color: '#1a1a1a', background: 'rgba(255,253,246,0.85)', padding: '2px 6px',
        textTransform: 'uppercase'
      }}>{label}</div>
    </button>
  )
}

function PhotoPlaceholder({ color = '#ffd6a5', label, h = 160, rot = 0, onClick }) {
  return (
    <button onClick={onClick} style={{
      all: 'unset', cursor: onClick ? 'zoom-in' : 'default', display: 'block',
      width: '100%', height: h, position: 'relative',
      background: `linear-gradient(135deg, ${color} 0%, ${color}cc 100%)`,
      boxShadow: '0 6px 14px rgba(20,40,90,0.18), inset 0 0 0 6px #fffdf6',
      transform: `rotate(${rot}deg)`,
      transition: 'transform .25s ease',
    }}
    onMouseEnter={e => { if (onClick) e.currentTarget.style.transform = `rotate(${rot}deg) scale(1.03)` }}
    onMouseLeave={e => { if (onClick) e.currentTarget.style.transform = `rotate(${rot}deg) scale(1)` }}
    >
      <div style={{
        position: 'absolute', inset: 6,
        backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.25) 0 8px, transparent 8px 18px)',
        mixBlendMode: 'overlay'
      }} />
      <div style={{
        position: 'absolute', left: 10, bottom: 8,
        fontFamily: "'Courier Prime', monospace", fontSize: 11, letterSpacing: 1,
        color: '#1a1a1a', background: 'rgba(255,253,246,0.85)', padding: '2px 6px',
        textTransform: 'uppercase'
      }}>{label}</div>
    </button>
  )
}

// ---------- Masthead ----------
function Masthead() {
  const today = todayString() + ' · VOL. IV'
  return (
    <header style={{
      position: 'relative',
      padding: '32px 24px 28px',
      margin: '24px auto 40px',
      maxWidth: 1200,
      border: '6px solid #ff6b35',
      outline: '2px solid #1a1a1a',
      outlineOffset: '6px',
      background: '#fffaf0',
      boxShadow: '0 18px 40px rgba(20,40,90,0.18)',
    }}>
      <div style={{
        position: 'absolute', top: -18, left: 24, background: '#ff6b35', color: '#fffaf0',
        padding: '4px 14px', fontFamily: "'Bebas Neue', 'Anton', sans-serif", letterSpacing: 3,
        fontSize: 18, transform: 'rotate(-2deg)'
      }}>SINCE 2020</div>
      <div style={{
        position: 'absolute', top: -18, right: 24, background: '#1a1a1a', color: '#fffaf0',
        padding: '4px 14px', fontFamily: "'Bebas Neue', 'Anton', sans-serif", letterSpacing: 3,
        fontSize: 18, transform: 'rotate(2deg)'
      }}>FREE · 무료</div>

      <Washi color="#ffd166" w={160} rot={-8} style={{ position: 'absolute', top: -12, left: '38%' }} />
      <Washi color="#90e0ef" w={120} rot={6} style={{ position: 'absolute', bottom: -10, right: '30%' }} />

      <div style={{
        textAlign: 'center', fontFamily: "'Courier Prime', monospace",
        fontSize: 13, letterSpacing: 3, color: '#3a4a6b',
        borderBottom: '2px dashed #3a4a6b', paddingBottom: 10, marginBottom: 14
      }}>
        {today.toUpperCase()}
      </div>

      <h1 style={{
        margin: 0, textAlign: 'center',
        fontFamily: "'Anton','Bebas Neue', sans-serif",
        fontSize: 'clamp(72px, 13vw, 184px)',
        lineHeight: 0.85,
        color: '#ff6b35',
        letterSpacing: '-2px',
        WebkitTextStroke: '2px #1a1a1a',
        textShadow: '6px 6px 0 #1a1a1a',
      }}>
        FAMILY <span style={{
          display: 'inline-block', transform: 'rotate(-3deg)',
          background: '#1a1a1a', color: '#fffaf0',
          padding: '0 18px', marginLeft: 8,
          WebkitTextStroke: '0',
          textShadow: 'none'
        }}>NEWS</span>
      </h1>

      <div style={{
        marginTop: 18, display: 'flex', justifyContent: 'space-between',
        alignItems: 'baseline', flexWrap: 'wrap', gap: 10,
        borderTop: '4px double #1a1a1a', paddingTop: 12,
        fontFamily: "'Playfair Display', serif",
      }}>
        <div style={{ fontSize: 22, fontStyle: 'italic', color: '#1a1a1a' }}>
          "All the news that's fit to fridge."
        </div>
        <div style={{ fontFamily: "'Courier Prime',monospace", fontSize: 13, letterSpacing: 2, color: '#3a4a6b' }}>
          SIA'S FAMILY · SEOUL BUREAU · ₩0
        </div>
      </div>
    </header>
  )
}

// ---------- Section heading ----------
function SectionHeading({ kicker, title, subtitle }) {
  return (
    <div style={{ borderBottom: '4px double #1a1a1a', paddingBottom: 10, marginBottom: 8 }}>
      <div style={{ fontFamily: "'Courier Prime',monospace", fontSize: 12, letterSpacing: 4, color: '#3a4a6b' }}>
        ▸ {kicker}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontFamily: "'Anton', 'Bebas Neue', sans-serif", fontSize: 56, letterSpacing: 1, color: '#1a1a1a' }}>{title}</h2>
        <div style={{ fontFamily: "'Caveat', cursive", fontSize: 28, color: '#3a7bd5' }}>{subtitle}</div>
      </div>
    </div>
  )
}

// ---------- Family strip ----------
function FamilyCard({ m, active, onClick, idx }) {
  const rot = [-1.5, 1, -0.8, 1.2, -0.4][idx + 1] || 0
  return (
    <button onClick={onClick} style={{
      all: 'unset', cursor: 'pointer',
      background: '#fffaf0',
      border: '3px solid #1a1a1a',
      padding: '16px 18px',
      transform: `rotate(${rot}deg)`,
      boxShadow: active ? `8px 8px 0 ${m.color}` : '4px 4px 0 #1a1a1a',
      transition: 'all .2s ease',
      position: 'relative',
      outline: active ? `3px solid ${m.color}` : 'none',
      outlineOffset: '4px'
    }}
    onMouseEnter={e => e.currentTarget.style.transform = `rotate(${rot}deg) translate(-2px,-2px)`}
    onMouseLeave={e => e.currentTarget.style.transform = `rotate(${rot}deg)`}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 54, height: 54, background: m.color, borderRadius: '50%',
          display: 'grid', placeItems: 'center', fontSize: 28,
          border: '2px solid #1a1a1a', flexShrink: 0
        }}>{m.emoji}</div>
        <div>
          <div style={{ fontFamily: "'Anton',sans-serif", fontSize: 32, lineHeight: 1, letterSpacing: 1, color: '#1a1a1a' }}>{m.name}</div>
          <div style={{ fontFamily: "'Courier Prime',monospace", fontSize: 11, letterSpacing: 2, color: '#3a4a6b', textTransform: 'uppercase' }}>{m.en}</div>
        </div>
      </div>
    </button>
  )
}

function FamilyStrip({ activeFilter, setFilter }) {
  return (
    <section style={{ maxWidth: 1200, margin: '0 auto 48px', padding: '0 24px' }}>
      <SectionHeading kicker="THE STAFF" title="우리 가족" subtitle="meet the contributors" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18, marginTop: 18 }}>
        <FamilyCard m={{ id: 'all', name: '전체', en: 'All posts', color: '#1a1a1a', emoji: '📰' }} active={activeFilter === 'all'} onClick={() => setFilter('all')} idx={-1} />
        {FAMILY.map((m, i) => (
          <FamilyCard key={m.id} m={m} active={activeFilter === m.id} onClick={() => setFilter(m.id)} idx={i} />
        ))}
      </div>
    </section>
  )
}

// ---------- Photo Gallery ----------
function PhotoGallery({ posts, onOpen }) {
  const photos = useMemo(() => {
    const all = []
    posts.forEach(p => (p.photos || []).forEach((ph, i) => all.push({ ...ph, postId: p.id, idx: i, author: p.author, title: p.title })))
    return all
  }, [posts])

  if (photos.length === 0) return null

  const PALETTE = ['#ffd6a5', '#caffbf', '#a0c4ff', '#ffadad', '#bdb2ff', '#ffc6ff', '#9bf6ff', '#fdffb6']

  return (
    <section style={{ maxWidth: 1200, margin: '0 auto 56px', padding: '0 24px' }}>
      <SectionHeading kicker="PHOTO DESK" title="이번 주 사진" subtitle="snapshots from sia's family" />
      <div style={{
        marginTop: 24,
        display: 'grid',
        gridTemplateColumns: 'repeat(12, 1fr)',
        gridAutoRows: '110px',
        gap: 14
      }}>
        {photos.map((p, i) => {
          const spans = [
            { c: 'span 5', r: 'span 2' }, { c: 'span 4', r: 'span 2' }, { c: 'span 3', r: 'span 2' },
            { c: 'span 4', r: 'span 2' }, { c: 'span 4', r: 'span 2' }, { c: 'span 4', r: 'span 2' },
          ]
          const span = spans[i % spans.length]
          const rot = ((i * 13) % 5 - 2) * 0.6
          return (
            <div key={i} style={{ gridColumn: span.c, gridRow: span.r, position: 'relative' }}>
              {p.url
                ? <Photo url={p.url} label={p.label || ''} h="100%" rot={rot} onClick={() => onOpen(i, photos)} />
                : <PhotoPlaceholder color={PALETTE[i % PALETTE.length]} label={p.label || ''} h="100%" rot={rot} onClick={() => onOpen(i, photos)} />
              }
              {i % 3 === 0 && <Washi color="#ffd166" w={70} rot={-12} style={{ position: 'absolute', top: -8, left: 14, zIndex: 2 }} />}
            </div>
          )
        })}
      </div>
    </section>
  )
}

// ---------- Lightbox ----------
function LBBtn({ children, onClick, dark }) {
  return (
    <button onClick={onClick} style={{
      fontFamily: "'Courier Prime',monospace", fontSize: 12, letterSpacing: 2,
      background: dark ? '#1a1a1a' : '#fffaf0', color: dark ? '#fffaf0' : '#1a1a1a',
      border: '2px solid #1a1a1a', padding: '6px 12px', cursor: 'pointer'
    }}>{children}</button>
  )
}

function Lightbox({ photo, onClose, onPrev, onNext }) {
  useEffect(() => {
    function k(e) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onNext()
      if (e.key === 'ArrowLeft') onPrev()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose, onNext, onPrev])

  if (!photo) return null
  const m = getMember(photo.author)
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(10,20,40,0.85)',
      display: 'grid', placeItems: 'center', zIndex: 1000, padding: 24,
      backdropFilter: 'blur(6px)'
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: '#fffaf0', padding: 20, maxWidth: 880, width: '100%',
        border: '6px solid #1a1a1a', boxShadow: '12px 12px 0 #ff6b35', position: 'relative'
      }}>
        <Washi color="#90e0ef" w={140} rot={-6} style={{ position: 'absolute', top: -14, left: 40 }} />
        {photo.url
          ? <Photo url={photo.url} label={photo.label || ''} h={460} />
          : <PhotoPlaceholder color="#ffd6a5" label={photo.label || ''} h={460} />
        }
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontFamily: "'Courier Prime',monospace" }}>
          <div style={{ fontSize: 14, letterSpacing: 2, color: '#3a4a6b' }}>
            <span style={{ background: m.color, color: '#fffaf0', padding: '2px 10px', marginRight: 8 }}>{m.name.toUpperCase()}</span>
            {photo.title}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <LBBtn onClick={onPrev}>← PREV</LBBtn>
            <LBBtn onClick={onNext}>NEXT →</LBBtn>
            <LBBtn onClick={onClose} dark>CLOSE ✕</LBBtn>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- Post card ----------
function PostCard({ post, onLike, onComment, onDelete }) {
  const m = getMember(post.author)
  const [draft, setDraft] = useState('')
  const [commentAuthor, setCommentAuthor] = useState('me')
  const [showAll, setShowAll] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const rot = [-0.6, 0.4, -0.3, 0.5, -0.4][post.id % 5] || 0

  const comments = post.comments || []
  const photos = post.photos || []

  async function handleComment(e) {
    e.preventDefault()
    if (!draft.trim() || submitting) return
    setSubmitting(true)
    await onComment(post.id, draft.trim(), commentAuthor)
    setDraft('')
    setSubmitting(false)
  }

  return (
    <article style={{
      background: '#fffaf0',
      border: '3px solid #1a1a1a',
      padding: '22px 24px 18px',
      transform: `rotate(${rot}deg)`,
      boxShadow: `8px 8px 0 ${m.color}`,
      position: 'relative',
      marginBottom: 36,
    }}>
      <Washi color={m.color} w={120} rot={-5} style={{ position: 'absolute', top: -11, left: 24, zIndex: 2, opacity: 0.85 }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px dashed #1a1a1a', paddingBottom: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 42, height: 42, background: m.color, border: '2px solid #1a1a1a', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 22 }}>{m.emoji}</div>
          <div>
            <div style={{ fontFamily: "'Anton',sans-serif", fontSize: 24, lineHeight: 1, color: '#1a1a1a', letterSpacing: 1 }}>
              {m.name.toUpperCase()} <span style={{ color: m.color }}>·</span> <span style={{ fontSize: 18, color: '#3a4a6b' }}>{m.en}</span>
            </div>
            <div style={{ fontFamily: "'Courier Prime',monospace", fontSize: 11, letterSpacing: 2, color: '#3a4a6b', marginTop: 2 }}>
              {new Date(post.created_at).toLocaleDateString('ko-KR')}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            fontFamily: "'Bebas Neue',sans-serif", fontSize: 14, letterSpacing: 3,
            background: '#1a1a1a', color: '#fffaf0', padding: '4px 10px'
          }}>#{post.tag}</div>
          <button onClick={() => {
            if (window.confirm('이 게시글을 삭제할까요?')) onDelete(post.id)
          }} style={{
            all: 'unset', cursor: 'pointer', fontSize: 16,
            background: '#fffaf0', border: '2px solid #1a1a1a',
            width: 28, height: 28, display: 'grid', placeItems: 'center',
            color: '#888', transition: 'all .15s'
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#ff4444'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = '#ff4444' }}
          onMouseLeave={e => { e.currentTarget.style.background = '#fffaf0'; e.currentTarget.style.color = '#888'; e.currentTarget.style.borderColor = '#1a1a1a' }}
          title="삭제">🗑</button>
        </div>
      </div>

      <h3 style={{ margin: '0 0 8px', fontFamily: "'Playfair Display', serif", fontSize: 34, lineHeight: 1.1, color: '#1a1a1a' }}>{post.title}</h3>
      <p style={{ margin: '0 0 14px', fontFamily: "'Gowun Dodum', sans-serif", fontSize: 18, lineHeight: 1.6, color: '#1a1a1a' }}>{post.body}</p>

      {photos.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: photos.length === 1 ? '1fr' : `repeat(${Math.min(photos.length, 3)}, 1fr)`,
          gap: 12, marginBottom: 14
        }}>
          {photos.map((p, i) => (
            <Photo key={i} url={p.url} label={p.label || ''} h={photos.length === 1 ? 260 : 180} rot={i % 2 === 0 ? -0.5 : 0.5} />
          ))}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, borderTop: '2px solid #1a1a1a', paddingTop: 12, flexWrap: 'wrap' }}>
        <button onClick={() => onLike(post.id, post.likes_count)} style={{
          all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
          fontFamily: "'Anton',sans-serif", fontSize: 22, color: post._liked ? '#ff6b35' : '#1a1a1a',
          padding: '4px 10px', border: '2px solid #1a1a1a',
          background: post._liked ? '#fff3e6' : '#fffaf0',
          transition: 'all .15s ease'
        }}>
          <span style={{ fontSize: 22, transform: post._liked ? 'scale(1.2)' : 'scale(1)', transition: 'transform .2s' }}>♥</span>
          <span>{post.likes_count}</span>
          <span style={{ fontFamily: "'Courier Prime',monospace", fontSize: 11, letterSpacing: 2 }}>LIKES</span>
        </button>
        <div style={{ fontFamily: "'Anton',sans-serif", fontSize: 22, color: '#1a1a1a' }}>
          💬 {comments.length} <span style={{ fontFamily: "'Courier Prime',monospace", fontSize: 11, letterSpacing: 2 }}>COMMENTS</span>
        </div>
      </div>

      <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed #1a1a1a' }}>
        {(showAll ? comments : comments.slice(0, 2)).map((c, i) => {
          const cm = getMember(c.who)
          return (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8, alignItems: 'flex-start' }}>
              <div style={{
                width: 28, height: 28, background: cm.color, border: '2px solid #1a1a1a',
                borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 14, flexShrink: 0
              }}>{cm.emoji}</div>
              <div style={{
                background: '#f4ecd8', border: '2px solid #1a1a1a', padding: '6px 12px',
                fontFamily: "'Gowun Dodum', sans-serif", fontSize: 16, color: '#1a1a1a', flex: 1
              }}>
                <strong style={{ color: cm.color, marginRight: 6 }}>{cm.name}</strong>{c.text}
              </div>
            </div>
          )
        })}
        {comments.length > 2 && (
          <button onClick={() => setShowAll(s => !s)} style={{
            all: 'unset', cursor: 'pointer',
            fontFamily: "'Courier Prime',monospace", fontSize: 12, letterSpacing: 2,
            color: '#3a4a6b', marginBottom: 10, marginLeft: 38
          }}>{showAll ? '▲ 댓글 접기' : `▼ 댓글 ${comments.length - 2}개 더 보기`}</button>
        )}

        <form onSubmit={handleComment} style={{ marginTop: 8 }}>
          {/* 작성자 선택 */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
            {FAMILY.map(f => (
              <button key={f.id} type="button" onClick={() => setCommentAuthor(f.id)} style={{
                fontFamily: "'Anton',sans-serif", fontSize: 14, letterSpacing: 1,
                border: '2px solid #1a1a1a', padding: '2px 8px', cursor: 'pointer',
                background: commentAuthor === f.id ? f.color : '#fffaf0',
                color: commentAuthor === f.id ? '#fffaf0' : '#1a1a1a',
                flexShrink: 0,
              }}>{f.emoji} {f.name}</button>
            ))}
          </div>
          {/* 댓글 입력 + 버튼 */}
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={draft} onChange={e => setDraft(e.target.value)}
              placeholder="댓글 남기기 · leave a comment"
              style={{
                flex: 1, minWidth: 0, border: '2px solid #1a1a1a', padding: '8px 12px',
                fontFamily: "'Gowun Dodum', sans-serif", fontSize: 16, background: '#fffaf0', outline: 'none'
              }} />
            <button type="submit" disabled={submitting} style={{
              border: '2px solid #1a1a1a', background: '#1a1a1a', color: '#fffaf0',
              fontFamily: "'Anton',sans-serif", fontSize: 16, letterSpacing: 1,
              padding: '6px 12px', cursor: 'pointer', flexShrink: 0,
            }}>POST</button>
          </div>
        </form>
      </div>
    </article>
  )
}

function Timeline({ posts, onLike, onComment, onDelete, filter }) {
  const filtered = filter === 'all' ? posts : posts.filter(p => p.author === filter)
  return (
    <section style={{ maxWidth: 920, margin: '0 auto 56px', padding: '0 24px' }}>
      <SectionHeading kicker="TIMELINE" title="최근 소식" subtitle="latest from sia's family desk" />
      <div style={{ marginTop: 28 }}>
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: 60, fontFamily: "'Caveat',cursive", fontSize: 32, color: '#3a4a6b' }}>
            아직 글이 없어요 · no posts yet
          </div>
        )}
        {filtered.map(p => (
          <PostCard key={p.id} post={p} onLike={onLike} onComment={onComment} onDelete={onDelete} />
        ))}
      </div>
    </section>
  )
}

// ---------- Composer ----------
function Composer({ onSubmit, onClose }) {
  const [author, setAuthor] = useState('me')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tag, setTag] = useState('DAILY')
  const [photoFiles, setPhotoFiles] = useState([])
  const [previews, setPreviews] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const fileRef = useRef()
  const m = getMember(author)

  function handleFileChange(e) {
    const files = Array.from(e.target.files)
    setPhotoFiles(prev => [...prev, ...files])
    files.forEach(f => {
      const reader = new FileReader()
      reader.onload = ev => setPreviews(prev => [...prev, { dataUrl: ev.target.result, name: f.name }])
      reader.readAsDataURL(f)
    })
    e.target.value = ''
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim() || !body.trim() || submitting) return
    setSubmitting(true)
    await onSubmit({ author, title, body, tag, photoFiles })
    setTitle(''); setBody(''); setPhotoFiles([]); setPreviews([]); setTag('DAILY')
    setSubmitting(false)
    onClose?.()
  }

  return (
    <section style={{ maxWidth: 920, margin: onClose ? '0 auto' : '0 auto 80px', padding: onClose ? '0' : '0 24px' }}>
      <SectionHeading kicker="WRITE-IN" title="새 소식 올리기" subtitle="add to the front page" />
      <form onSubmit={handleSubmit} style={{
        marginTop: 24, background: '#fffaf0', border: '4px solid #1a1a1a',
        padding: onClose ? 14 : 24, position: 'relative', boxShadow: `10px 10px 0 ${m.color}`
      }}>
        <Washi color="#ffd166" w={140} rot={-4} style={{ position: 'absolute', top: -12, left: 30 }} />
        <Washi color="#90e0ef" w={100} rot={6} style={{ position: 'absolute', top: -10, right: 40 }} />
        {onClose && (
          <button type="button" onClick={onClose} style={{
            position: 'absolute', top: 8, right: 8,
            fontFamily: "'Anton',sans-serif", fontSize: 16,
            border: '2px solid #1a1a1a', background: '#fffaf0',
            width: 32, height: 32, cursor: 'pointer', lineHeight: '28px',
          }}>✕</button>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          <span style={{ fontFamily: "'Courier Prime',monospace", fontSize: 12, letterSpacing: 2, color: '#3a4a6b', alignSelf: 'center', marginRight: 6 }}>BYLINE:</span>
          {FAMILY.map(f => (
            <button key={f.id} type="button" onClick={() => setAuthor(f.id)} style={{
              fontFamily: "'Anton',sans-serif", fontSize: 14, letterSpacing: 1,
              border: '2px solid #1a1a1a', padding: '3px 9px', cursor: 'pointer',
              background: author === f.id ? f.color : '#fffaf0',
              color: author === f.id ? '#fffaf0' : '#1a1a1a'
            }}>{f.emoji} {f.name}</button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          <span style={{ fontFamily: "'Courier Prime',monospace", fontSize: 12, letterSpacing: 2, color: '#3a4a6b', alignSelf: 'center', marginRight: 6 }}>SECTION:</span>
          {TAGS.map(t => (
            <button key={t} type="button" onClick={() => setTag(t)} style={{
              fontFamily: "'Bebas Neue',sans-serif", fontSize: 11, letterSpacing: 2,
              border: '2px solid #1a1a1a', padding: '2px 7px', cursor: 'pointer',
              background: tag === t ? '#1a1a1a' : '#fffaf0',
              color: tag === t ? '#fffaf0' : '#1a1a1a'
            }}>#{t}</button>
          ))}
        </div>

        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="헤드라인 · headline"
          style={{
            width: '100%', border: 'none', borderBottom: '3px solid #1a1a1a',
            fontFamily: "'Playfair Display',serif", fontSize: 22, padding: '6px 0',
            background: 'transparent', outline: 'none', marginBottom: 12
          }} />
        <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="오늘 무슨 일이 있었나요? · what happened today?"
          rows={4}
          style={{
            width: '100%', border: '2px dashed #1a1a1a', padding: 12,
            fontFamily: "'Gowun Dodum', sans-serif", fontSize: 15, background: '#fffdf6',
            outline: 'none', resize: 'vertical', marginBottom: 14
          }} />

        {previews.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(previews.length, 4)}, 1fr)`, gap: 10, marginBottom: 14 }}>
            {previews.map((p, i) => (
              <div key={i} style={{ position: 'relative', height: 120, overflow: 'hidden', boxShadow: 'inset 0 0 0 4px #fffdf6' }}>
                <img src={p.dataUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button type="button" onClick={() => {
                  setPhotoFiles(prev => prev.filter((_, j) => j !== i))
                  setPreviews(prev => prev.filter((_, j) => j !== i))
                }} style={{
                  position: 'absolute', top: 4, right: 4, background: '#1a1a1a', color: '#fff',
                  border: 'none', borderRadius: '50%', width: 22, height: 22, cursor: 'pointer', fontSize: 12
                }}>✕</button>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" onClick={() => fileRef.current.click()} style={{
            fontFamily: "'Anton',sans-serif", fontSize: 14, letterSpacing: 2,
            border: '2px solid #1a1a1a', background: '#fffaf0', padding: '5px 10px', cursor: 'pointer'
          }}>📷 사진 추가 · ADD PHOTO</button>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFileChange} style={{ display: 'none' }} />
          <button type="submit" disabled={submitting} style={{
            fontFamily: "'Anton',sans-serif", fontSize: 18, letterSpacing: 3,
            border: '3px solid #1a1a1a', background: submitting ? '#ccc' : '#ff6b35', color: '#fffaf0',
            padding: '6px 18px', cursor: submitting ? 'not-allowed' : 'pointer', boxShadow: '4px 4px 0 #1a1a1a'
          }}>{submitting ? '업로드 중...' : '발행하기 · PUBLISH'}</button>
        </div>
      </form>
    </section>
  )
}

// ---------- Footer ----------
function Footer() {
  return (
    <footer style={{
      borderTop: '6px double #1a1a1a', padding: '32px 24px', textAlign: 'center',
      fontFamily: "'Courier Prime',monospace", fontSize: 13, letterSpacing: 2, color: '#1a1a1a',
      background: '#fffaf0', marginTop: 40
    }}>
      ★ ★ ★ &nbsp;&nbsp; SIA'S FAMILY NEWS &nbsp;·&nbsp; PUBLISHED WITH LOVE FROM THE LIVING ROOM &nbsp;·&nbsp; SEOUL &nbsp;&nbsp; ★ ★ ★
      <div style={{ marginTop: 8, fontFamily: "'Caveat',cursive", fontSize: 24, color: '#3a4a6b' }}>
        가족이라서 다행이야 ♥
      </div>
    </footer>
  )
}

// ---------- App ----------
export default function App() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [lightbox, setLightbox] = useState(null)
  const [showComposer, setShowComposer] = useState(false)

  useEffect(() => {
    loadPosts()
  }, [])

  async function loadPosts() {
    setLoading(true)
    const { data, error } = await supabase
      .from('posts')
      .select('*, photos(*), comments(*)')
      .order('created_at', { ascending: false })
    if (!error && data) setPosts(data)
    setLoading(false)
  }

  async function handleLike(postId, currentCount) {
    setPosts(ps => ps.map(p => p.id === postId
      ? { ...p, likes_count: p._liked ? currentCount - 1 : currentCount + 1, _liked: !p._liked }
      : p
    ))
    await supabase.from('posts').update({ likes_count: currentCount + 1 }).eq('id', postId)
  }

  async function handleComment(postId, text, who = 'me') {
    const { data } = await supabase.from('comments')
      .insert({ post_id: postId, who, text })
      .select().single()
    if (data) {
      setPosts(ps => ps.map(p => p.id === postId
        ? { ...p, comments: [...(p.comments || []), data] }
        : p
      ))
    }
  }

  async function handleDelete(postId) {
    setPosts(ps => ps.filter(p => p.id !== postId))
    await supabase.from('posts').delete().eq('id', postId)
  }

  async function handleSubmit({ author, title, body, tag, photoFiles }) {
    const { data: newPost, error } = await supabase.from('posts')
      .insert({ author, title, body, tag, likes_count: 0 })
      .select().single()
    if (error) {
      alert(`게시글 저장 실패: ${error.message}`)
      return
    }
    if (!newPost) return

    const uploadedPhotos = []
    for (const file of photoFiles) {
      const compressed = await compressImage(file)
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`
      const { error: upErr } = await supabase.storage.from('photos').upload(path, compressed)
      if (upErr) {
        console.error('사진 업로드 실패:', upErr.message)
        continue
      }
      const { data: urlData } = supabase.storage.from('photos').getPublicUrl(path)
      const { data: photoRow } = await supabase.from('photos')
        .insert({ post_id: newPost.id, url: urlData.publicUrl, label: file.name.replace(/\.[^.]+$/, '') })
        .select().single()
      if (photoRow) uploadedPhotos.push(photoRow)
    }

    setPosts(ps => [{ ...newPost, photos: uploadedPhotos, comments: [] }, ...ps])
  }

  const allPhotos = useMemo(() => {
    const all = []
    posts.forEach(p => (p.photos || []).forEach((ph, i) => all.push({ ...ph, postId: p.id, idx: i, author: p.author, title: p.title })))
    return all
  }, [posts])

  const lbPhoto = lightbox ? allPhotos[lightbox.idx] : null
  const next = useCallback(() => setLightbox(lb => lb && ({ idx: (lb.idx + 1) % allPhotos.length })), [allPhotos.length])
  const prev = useCallback(() => setLightbox(lb => lb && ({ idx: (lb.idx - 1 + allPhotos.length) % allPhotos.length })), [allPhotos.length])

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 20% 0%, #e8f4ff 0%, transparent 50%), radial-gradient(circle at 80% 100%, #b8dcff 0%, transparent 50%), #cfe6ff',
      position: 'relative',
      paddingTop: 8,
    }}>
      <PaperGrain />
      <div style={{ position: 'relative', zIndex: 2 }}>
        <Masthead />
        <div style={{ textAlign: 'center', margin: '-16px 0 32px' }}>
          <div style={{ fontFamily: "'Caveat',cursive", fontSize: 28, color: '#3a7bd5' }}>scroll for the latest ↓</div>
        </div>
        <FamilyStrip activeFilter={filter} setFilter={setFilter} />
        {loading
          ? <div style={{ textAlign: 'center', padding: 80, fontFamily: "'Caveat',cursive", fontSize: 32, color: '#3a4a6b' }}>불러오는 중… loading</div>
          : <>
              <PhotoGallery posts={posts} onOpen={(idx) => setLightbox({ idx })} />
              <Timeline posts={posts} onLike={handleLike} onComment={handleComment} onDelete={handleDelete} filter={filter} />
            </>
        }
        <Footer />
      </div>
      <button
        onClick={() => setShowComposer(true)}
        style={{
          position: 'fixed', bottom: 32, right: 32, zIndex: 100,
          fontFamily: "'Anton',sans-serif", fontSize: 18, letterSpacing: 2,
          border: '3px solid #1a1a1a', background: '#ff6b35', color: '#fffaf0',
          padding: '12px 20px', cursor: 'pointer', boxShadow: '4px 4px 0 #1a1a1a',
        }}
      >✏ 새소식 올리기</button>
      {showComposer && (
        <div
          onClick={() => setShowComposer(false)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.65)',
            zIndex: 200, display: 'flex', alignItems: 'flex-start',
            justifyContent: 'center', padding: '24px 12px', overflowY: 'auto',
          }}
        >
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 920 }}>
            <Composer onSubmit={handleSubmit} onClose={() => setShowComposer(false)} />
          </div>
        </div>
      )}
      <Lightbox photo={lbPhoto} onClose={() => setLightbox(null)} onNext={next} onPrev={prev} />
    </div>
  )
}
