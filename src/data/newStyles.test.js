import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { isBaseStyle } from '../utils/baseStyleBoost.js'

const styles = JSON.parse(readFileSync(new URL('./styles.json', import.meta.url), 'utf8'))
const styleMap = new Map(styles.map(style => [style.id, style]))
const sourceManifest = JSON.parse(readFileSync(
  new URL('../../local-reader/reference-data/hbrquest/manifest.json', import.meta.url),
  'utf8'
))
const sourceIdByStyleId = JSON.parse(readFileSync(
  new URL('../../local-reader/reference-data/style-map.json', import.meta.url),
  'utf8'
))

const readStyleImageDimensions = imageUrl => {
  const bytes = readFileSync(new URL(`../../public${imageUrl}`, import.meta.url))

  if (bytes.subarray(1, 4).toString('ascii') === 'PNG') {
    return {
      width: bytes.readUInt32BE(16),
      height: bytes.readUInt32BE(20)
    }
  }

  const type = bytes.toString('ascii', 12, 16)

  if (type === 'VP8X') {
    return {
      width: 1 + bytes.readUIntLE(24, 3),
      height: 1 + bytes.readUIntLE(27, 3)
    }
  }

  if (type === 'VP8 ') {
    return {
      width: bytes.readUInt16LE(26) & 0x3fff,
      height: bytes.readUInt16LE(28) & 0x3fff
    }
  }

  if (type === 'VP8L') {
    const bits = bytes.readUInt32LE(21)
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1
    }
  }

  throw new Error(`Unsupported WebP type: ${type}`)
}

const assertSquareStyleImage = style => {
  const { width, height } = readStyleImageDimensions(style.image_url)

  assert.equal(width, height)
  assert.equal(width >= 200 && width <= 500, true)
}

describe('new resonance styles', () => {
  it('marks every Angel Beats collaboration SS style as limited resonance', () => {
    const expected = new Map([
      ['tachibana_kanade_earth_angel', 'Earth Angel (레조넌스)'],
      ['tachibana_kanade_soaring_sword', '천상의 검 (레조넌스)'],
      ['nakamura_yuri_rain_fire', 'Rain Fire (레조넌스)'],
      ['nakamura_yuri_extraordinary', '비일상 (레조넌스)'],
      ['irie_miyuki_faraway_eden', 'Faraway Eden (레조넌스)'],
      ['yoshioka_yui_base', 'Stir Soul Song (레조넌스)'],
      ['iwasawa_masami_base', 'Dreamlike Days (레조넌스)'],
    ])
    const officialSourceIds = new Set(sourceManifest.entries
      .filter(entry => entry.team === 'Angel Beats' && entry.tier === 'SSR')
      .map(entry => entry.source_id))
    const mappedStyleIds = new Set(Object.entries(sourceIdByStyleId)
      .filter(([, sourceId]) => officialSourceIds.has(sourceId))
      .map(([styleId]) => styleId))

    assert.deepEqual(mappedStyleIds, new Set(expected.keys()))

    for (const [id, styleName] of expected) {
      const style = styleMap.get(id)

      assert.equal(style?.style_name, styleName, `${id} style name`)
      assert.equal(style?.isResonance, true, `${id} resonance flag`)
      assert.equal(style?.isLimited, true, `${id} limited flag`)
      assertSquareStyleImage(style)
    }

    assert.equal(isBaseStyle(styleMap.get('yoshioka_yui_base')), true)
    assert.equal(isBaseStyle(styleMap.get('iwasawa_masami_base')), true)
  })

  it('marks only the newest release group as latest', () => {
    const latestStyleIds = styles
      .filter(style => style.isLatest)
      .map(style => style.id)

    assert.deepEqual(latestStyleIds, [
      'tsukishiro_monaka_divine_beast_res'
    ])
  })

  it('adds limited Monaka divine beast resonance with both fire and light elements and reviewed source ID', () => {
    const style = styleMap.get('tsukishiro_monaka_divine_beast_res')
    assert.equal(style?.character_name, '츠키시로 모나카')
    assert.equal(style?.style_name, '신수이문담 강맹의 사자 (레조넌스)')
    assert.equal(style?.unit, '30G')
    assert.equal(style?.element, '화')
    assert.deepEqual(style?.elements, ['화', '광'])
    assert.equal(style?.isLimited, true)
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLatest, true)
    assertSquareStyleImage(style)
    assert.equal(sourceIdByStyleId[style.id], 1004208)
    const source = sourceManifest.entries.find(entry => entry.source_id === 1004208)
    assert.equal(source?.character_label, 'MTsukishiro')
    assert.equal(source?.file, 'cards/MTsukishiroAun_R3_Select.webp')
  })

  it('adds Karen midnight soul harvest with the reviewed dark resonance game card mapping', () => {
    const id = 'asakura_karen_midnight_soul_harvest_res'
    const style = styleMap.get(id)

    assert.equal(style?.character_name, '아사쿠라 카렌')
    assert.equal(style?.style_name, '한밤중의 소울 하베스트 (레조넌스)')
    assert.equal(style?.unit, '31A')
    assert.equal(style?.element, '암')
    assert.deepEqual(style?.elements, ['암'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isUniform, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, `/images/styles/${id}.webp`)
    assertSquareStyleImage(style)
    assert.equal(sourceIdByStyleId[id], 1001510)
    const source = sourceManifest.entries.find(entry => entry.source_id === 1001510)
    assert.equal(source?.character_label, 'KAsakura')
    assert.equal(source?.tier, 'SSR')
    assert.equal(source?.file, 'cards/KAsakuraAutumn2026_R3_Select.webp')
  })

  it('adds Satsuki Mari thrilling nurse call resonance with light element and verified local image', () => {
    const style = styleMap.get('satsuki_mari_thrilling_nurse_call_res')

    assert.equal(style?.character_name, '사츠키 마리')
    assert.equal(style?.style_name, '전율의 너스 콜 (레조넌스)')
    assert.equal(style?.unit, '31C')
    assert.equal(style?.element, '광')
    assert.deepEqual(style?.elements, ['광'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isUniform, false)
    assert.equal(style?.isLatest, undefined)
    assert.deepEqual(style?.nicknames, ['사츠키', '마리', '너스 콜'])
    assert.equal(style?.image_url, '/images/styles/satsuki_mari_thrilling_nurse_call_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/satsuki_mari_thrilling_nurse_call_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Ishii Iroha forbidden synthesize resonance with dark element and verified local image', () => {
    const style = styleMap.get('ishii_iroha_forbidden_synthesize_res')

    assert.equal(style?.character_name, '이시이 이로하')
    assert.equal(style?.style_name, '금기의 신시사이즈 (레조넌스)')
    assert.equal(style?.unit, '31D')
    assert.equal(style?.element, '암')
    assert.deepEqual(style?.elements, ['암'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isUniform, false)
    assert.equal(style?.isLatest, undefined)
    assert.deepEqual(style?.nicknames, ['이시이', '이로하', '신시사이즈'])
    assert.equal(style?.image_url, '/images/styles/ishii_iroha_forbidden_synthesize_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/ishii_iroha_forbidden_synthesize_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Izumi Yuki Fleur Enchantee resonance with ice element and verified local image', () => {
    const style = styleMap.get('izumi_yuki_fleur_enchantee_res')

    assert.equal(style?.character_name, '이즈미 유키')
    assert.equal(style?.style_name, '플뢰르 앙샹떼 (레조넌스)')
    assert.equal(style?.unit, '31A')
    assert.equal(style?.element, '빙')
    assert.deepEqual(style?.elements, ['빙'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isUniform, false)
    assert.equal(style?.isLatest, undefined)
    assert.deepEqual(style?.nicknames, ['이즈미', '유키', '할로윈'])
    assert.equal(style?.image_url, '/images/styles/izumi_yuki_fleur_enchantee_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/izumi_yuki_fleur_enchantee_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Mikoto Fubuki broken night muse resonance with fire element and verified local image', () => {
    const style = styleMap.get('mikoto_fubuki_broken_night_muse_res')

    assert.equal(style?.character_name, '미코토 후부키')
    assert.equal(style?.style_name, '밤의 망가진 뮤즈 (레조넌스)')
    assert.equal(style?.unit, '31D')
    assert.equal(style?.element, '화')
    assert.deepEqual(style?.elements, ['화'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isUniform, false)
    assert.equal(style?.isLatest, undefined)
    assert.deepEqual(style?.nicknames, ['미코토', '후부키', '뮤즈'])
    assert.equal(style?.image_url, '/images/styles/mikoto_fubuki_broken_night_muse_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/mikoto_fubuki_broken_night_muse_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Murofushi Risa healing lap pillow resonance with thunder element and verified local image', () => {
    const style = styleMap.get('murofushi_risa_healing_lap_pillow_res')

    assert.equal(style?.character_name, '무로후시 리사')
    assert.equal(style?.style_name, '힐링 랩 필로 (레조넌스)')
    assert.equal(style?.unit, '31D')
    assert.equal(style?.element, '뇌')
    assert.deepEqual(style?.elements, ['뇌'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isUniform, false)
    assert.equal(style?.isLatest, undefined)
    assert.deepEqual(style?.nicknames, ['무로후시', '리사', '랩 필로'])
    assert.equal(style?.image_url, '/images/styles/murofushi_risa_healing_lap_pillow_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/murofushi_risa_healing_lap_pillow_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Eileen Redmain Spot of Tea resonance with neutral element and verified local image', () => {
    const style = styleMap.get('eileen_redmain_spot_of_tea_res')

    assert.equal(style?.character_name, '아이린 레드메인')
    assert.equal(style?.style_name, 'Spot of Tea (레조넌스)')
    assert.equal(style?.unit, '31X')
    assert.equal(style?.element, '무')
    assert.deepEqual(style?.elements, ['무'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/eileen_redmain_spot_of_tea_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/eileen_redmain_spot_of_tea_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Oshima Muua swim all out resonance with light element and verified local image', () => {
    const style = styleMap.get('oshima_muua_swim_all_out_res')

    assert.equal(style?.character_name, '오오시마 무우아')
    assert.equal(style?.style_name, '스윔 올아웃 (레조넌스)')
    assert.equal(style?.unit, '31E')
    assert.equal(style?.element, '광')
    assert.deepEqual(style?.elements, ['광'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/oshima_muua_swim_all_out_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/oshima_muua_swim_all_out_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Bungo Yayoi summer vacation resonance with thunder element and verified local image', () => {
    const style = styleMap.get('bungo_yayoi_summer_vacation_res')

    assert.equal(style?.character_name, '분고 야요이')
    assert.equal(style?.style_name, '여름 방학을 정복합니다요! (레조넌스)')
    assert.equal(style?.unit, '31C')
    assert.equal(style?.element, '뇌')
    assert.deepEqual(style?.elements, ['뇌'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/bungo_yayoi_summer_vacation_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/bungo_yayoi_summer_vacation_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Sugawara Chie summer night butterfly resonance with fire element and verified local image', () => {
    const style = styleMap.get('sugawara_chie_summer_night_butterfly_res')

    assert.equal(style?.character_name, '스가와라 치에')
    assert.equal(style?.style_name, '서머 나이트 버터플라이 (레조넌스)')
    assert.equal(style?.unit, '30G')
    assert.equal(style?.element, '화')
    assert.deepEqual(style?.elements, ['화'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/sugawara_chie_summer_night_butterfly_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/sugawara_chie_summer_night_butterfly_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Minase Ichigo Valkyrie resonance with ice and dark elements and verified local image', () => {
    const style = styleMap.get('minase_ichigo_unison_res')

    assert.equal(style?.character_name, '미나세 이치고')
    assert.equal(style?.style_name, '쌍성의 발키리 (레조넌스)')
    assert.equal(style?.unit, '31B')
    assert.equal(style?.element, '빙')
    assert.deepEqual(style?.elements, ['빙', '암'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/minase_ichigo_unison_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/minase_ichigo_unison_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Naruse Hikari hunter resonance with void element and verified local image', () => {
    const style = styleMap.get('naruse_hikari_hunter_res')

    assert.equal(style?.character_name, '나루세 히카리')
    assert.equal(style?.style_name, '침착한 사냥꾼 (레조넌스)')
    assert.equal(style?.unit, '19A')
    assert.equal(style?.element, '허')
    assert.deepEqual(style?.elements, ['허'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/naruse_hikari_hunter_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/naruse_hikari_hunter_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Oshima Ichiko admiral resonance with light element and verified local image', () => {
    const style = styleMap.get('oshima_ichiko_admiral_res')

    assert.equal(style?.character_name, '오오시마 이치코')
    assert.equal(style?.style_name, '해변의 마드무아젤 (레조넌스)')
    assert.equal(style?.unit, '31E')
    assert.equal(style?.element, '광')
    assert.deepEqual(style?.elements, ['광'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/oshima_ichiko_admiral_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/oshima_ichiko_admiral_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Oshima Yotsuba summer float resonance with light element and verified local image', () => {
    const style = styleMap.get('oshima_yotsuba_summer_float_res')

    assert.equal(style?.character_name, '오오시마 요츠하')
    assert.equal(style?.style_name, '느긋한 여름의 플로트 (레조넌스)')
    assert.equal(style?.unit, '31E')
    assert.equal(style?.element, '광')
    assert.deepEqual(style?.elements, ['광'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/oshima_yotsuba_summer_float_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/oshima_yotsuba_summer_float_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Hanamura Shiki evening fireworks resonance with ice element and verified local image', () => {
    const style = styleMap.get('hanamura_shiki_evening_fireworks_res')

    assert.equal(style?.character_name, '하나무라 시키')
    assert.equal(style?.style_name, '저녁 불꽃놀이의 녹턴 (레조넌스)')
    assert.equal(style?.unit, '31F')
    assert.equal(style?.element, '빙')
    assert.deepEqual(style?.elements, ['빙'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/hanamura_shiki_evening_fireworks_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/hanamura_shiki_evening_fireworks_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Charlotta princess resonance with fire element and verified local image', () => {
    const style = styleMap.get('charlotta_princess_res')

    assert.equal(style?.character_name, '샬로타 스코폽스카야')
    assert.equal(style?.style_name, '이국의 프린쳇사 (레조넌스)')
    assert.equal(style?.unit, '31X')
    assert.equal(style?.element, '화')
    assert.deepEqual(style?.elements, ['화'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/charlotta_princess_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/charlotta_princess_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Ri Yunfa Haochi with dark element and verified local image', () => {
    const style = styleMap.get('ri_yunfa_haochi')

    assert.equal(style?.character_name, '리 잉시아')
    assert.equal(style?.style_name, '하오츠♪ 포만감의 도원향')
    assert.equal(style?.unit, '31X')
    assert.equal(style?.element, '암')
    assert.deepEqual(style?.elements, ['암'])
    assert.equal(style?.isResonance, false)
    assert.equal(style?.isLimited, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/ri_yunfa_haochi.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/ri_yunfa_haochi.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Kayamori Ruka Joker with dark element and verified local image', () => {
    const style = styleMap.get('kayamori_ruka_joker_res')

    assert.equal(style?.character_name, '카야모리 루카')
    assert.equal(style?.style_name, 'TAKE YOUR HEART (레조넌스)')
    assert.equal(style?.unit, '31A')
    assert.equal(style?.element, '암')
    assert.deepEqual(style?.elements, ['암'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/kayamori_ruka_joker_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/kayamori_ruka_joker_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Violet with light element and verified local image', () => {
    const style = styleMap.get('violet_faith_res')

    assert.equal(style?.character_name, '바이올렛')
    assert.equal(style?.style_name, '흔들림 없는 신념 (레조넌스)')
    assert.equal(style?.unit, 'P5R')
    assert.equal(style?.element, '광')
    assert.deepEqual(style?.elements, ['광'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLimited, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/violet_faith_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/violet_faith_res.webp', import.meta.url)), true)
    assertSquareStyleImage(style)
  })

  it('adds Queen with P5R unit and verified local image', () => {
    const style = styleMap.get('queen_persona_res')

    assert.equal(style?.character_name, '퀸')
    assert.equal(style?.style_name, '혜안의 여교황 (레조넌스)')
    assert.equal(style?.unit, 'P5R')
    assert.equal(style?.element, '무')
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/queen_persona_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/queen_persona_res.webp', import.meta.url)), true)
  })

  it('adds Mona as the P5R event SS style with a verified local image', () => {
    const style = styleMap.get('mona_morgana')

    assert.equal(style?.character_name, '모나')
    assert.equal(style?.style_name, '여명의 마술사')
    assert.equal(style?.unit, 'P5R')
    assert.equal(style?.element, '암')
    assert.equal(style?.isResonance, false)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/mona_morgana.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/mona_morgana.webp', import.meta.url)), true)
  })

  it('adds Tojo Tsukasa persona with fire element and verified local image', () => {
    const style = styleMap.get('tojo_tsukasa_persona_res')

    assert.equal(style?.character_name, '토죠 츠카사')
    assert.equal(style?.style_name, '격정의 팜 파탈 (레조넌스)')
    assert.equal(style?.unit, '31A')
    assert.equal(style?.element, '화')
    assert.deepEqual(style?.elements, ['화'])
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/tojo_tsukasa_persona_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/tojo_tsukasa_persona_res.webp', import.meta.url)), true)
  })

  it('adds Byakko with dark element and verified local image', () => {
    const style = styleMap.get('byakko_white_fang_res')

    assert.equal(style?.character_name, '뱌코')
    assert.equal(style?.style_name, '전장의 하얀 송곳니 (레조넌스)')
    assert.equal(style?.unit, '31B')
    assert.equal(style?.element, '암')
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/byakko_white_fang_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/byakko_white_fang_res.webp', import.meta.url)), true)
  })

  it('adds Natsume Inori with ice element and composited icon image', () => {
    const style = styleMap.get('natsume_inori_hanakage_res')

    assert.equal(style?.character_name, '나츠메 이노리')
    assert.equal(style?.style_name, '화영 (레조넌스)')
    assert.equal(style?.unit, '31F')
    assert.equal(style?.element, '빙')
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/natsume_inori_hanakage_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/natsume_inori_hanakage_res.webp', import.meta.url)), true)
  })

  it('adds Kurosawa Maki with thunder element and composited icon image', () => {
    const style = styleMap.get('kurosawa_maki_empress_res')

    assert.equal(style?.character_name, '쿠로사와 마키')
    assert.equal(style?.style_name, '여제 (레조넌스)')
    assert.equal(style?.unit, '31F')
    assert.equal(style?.element, '뇌')
    assert.equal(style?.isResonance, true)
    assert.equal(style?.isLatest, undefined)
    assert.equal(style?.image_url, '/images/styles/kurosawa_maki_empress_res.webp')
    assert.equal(existsSync(new URL('../../public/images/styles/kurosawa_maki_empress_res.webp', import.meta.url)), true)
  })
})
