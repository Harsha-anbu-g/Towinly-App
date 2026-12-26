// Landing story (handoff 3o): the website's 6 landing slides as a vertical
// paged deck, copy VERBATIM from landingSlides.js. Right edge carries the
// journey rail — 6 dots on a hairline track, a sky "walked" line, and the
// tortoise mark walking down (head-up on arrival), with an 0N/06 counter.
// Shown on first launch only (towin-onboarded flag); Log in / Start exits
// mark the flag and route on. One filled primary: Start, on the last slide.
import { useRouter } from 'expo-router';
import {
  Armchair,
  BadgeCheck,
  Bell,
  Coffee,
  Eye,
  HandHeart,
  Link2,
  MessageCircle,
  Phone,
  Share2,
  Star,
  TrendingUp,
  Users,
  Video,
} from '../../src/components/icons';
import { useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TortoiseMark, { IntroBrandLockup } from '../../src/components/TortoiseMark';
import TrustShell from '../../src/components/TrustShell';
import LogoStage from '../../src/components/logo3d/LogoStage';
import Button from '../../src/components/ui/Button';
import { COPY, CHAPTERS, STAGES } from '../../src/data/landingSlides';
import { markOnboarded } from '../../src/lib/onboarding';
import { useReducedMotion } from '../../src/lib/useReducedMotion';
import { DURATION, EASE } from '../../src/theme/motion';
import { fontScaleCaps } from '../../src/theme/tokens';
import { useTheme } from '../../src/theme/ThemeContext';
import { tr } from '../../src/i18n';
import emphasize from '../../src/i18n/emphasize';
import LanguagePicker from '../../src/components/LanguagePicker';

// Indexed to match STAGES (src/lib/trustStages.js), not keyed by the rung's
// words: the names live in one file now (HARD-110). The last rung is the goal
// marker and draws the tortoise instead of an icon.
const STAGE_ICONS = [Link2, MessageCircle, Phone, Video, Share2, Coffee];

function Title({ children }) {
  const { t, fontFamily } = useTheme();
  return (
    <Text style={{ fontFamily: fontFamily.display, fontSize: 27, color: t.ink, letterSpacing: -0.5, lineHeight: 32, textAlign: 'center', marginBottom: 12 }}>
      {children}
    </Text>
  );
}

function Lead({ children, size = 16 }) {
  const { t } = useTheme();
  return (
    <Text style={{ fontSize: size, color: t.inkSlate, lineHeight: size * 1.55, textAlign: 'center', marginBottom: 16 }}>
      {children}
    </Text>
  );
}

function NoteBox({ children }) {
  const { t, type } = useTheme();
  return (
    <View style={{ backgroundColor: t.canvas, borderWidth: 1, borderColor: t.border, borderRadius: 14, padding: 16 }}>
      <Text style={{ fontSize: type.body, color: t.inkSlate, lineHeight: 21 }}>{children}</Text>
    </View>
  );
}

function MiniCard({ title, badge, stars, Icon, children }) {
  const { t, radius, type } = useTheme();
  return (
    <View style={{ backgroundColor: t.canvas, borderWidth: 1, borderColor: t.border, borderRadius: 14, padding: 12, width: '100%' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
          {Icon ? <Icon size={15} strokeWidth={2.2} color={t.inkSlate} /> : null}
          <Text style={{ fontSize: type.body, fontWeight: '600', color: t.ink }}>{title}</Text>
        </View>
        {badge ? (
          <View style={{ backgroundColor: t.greenTint, borderWidth: 1, borderColor: t.greenLine, borderRadius: radius.pill, paddingVertical: 2, paddingHorizontal: 12 }}>
            <Text style={{ fontSize: type.caption, fontWeight: '600', color: t.trustGold }}>{badge}</Text>
          </View>
        ) : null}
      </View>
      {stars ? (
        <View
          // `accessible` is what makes the label reach VoiceOver: React Native
          // derives isAccessibilityElement from it, and on a plain View it
          // defaults false, so the label was dropped and five unlabelled Star
          // paths announced nothing at all. Collapsing the row into one
          // element is the intent: the stars are a single rating, not five
          // things.
          accessible
          accessibilityRole="image"
          accessibilityLabel={tr('five stars')}
          style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} size={12} color={t.trustGold} fill={t.trustGold} />
          ))}
        </View>
      ) : null}
      <Text style={{ fontSize: type.meta, color: t.inkSlate, lineHeight: 19 }}>{children}</Text>
    </View>
  );
}

// One slide of the story. Index picks the layout; copy comes from COPY.
const ROLE_DOORS = [
  { role: 'ELDER', Icon: Armchair, label: () => tr('Elder') },
  { role: 'HELPER', Icon: HandHeart, label: () => tr('Helper') },
  { role: 'FAMILY', Icon: Users, label: () => tr('Family') },
];

function RoleDoors({ onRole, onDemo }) {
  const { t, radius, type } = useTheme();
  return (
    <View style={{ alignSelf: 'stretch', marginTop: 24 }}>
      <Text style={{ fontSize: type.body, fontWeight: '600', color: t.ink, textAlign: 'center', marginBottom: 12 }}>
        {tr('First, who are you joining as?')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        {ROLE_DOORS.map(({ role, Icon, label }) => (
          <Pressable
            key={role}
            accessibilityRole="button"
            onPress={() => onRole(role)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              minHeight: 48,
              paddingHorizontal: 20,
              borderRadius: radius.pill,
              borderWidth: 1.5,
              borderColor: t.blueSoft,
              backgroundColor: t.canvas,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Icon size={18} strokeWidth={2} color={t.blueDeep} />
            <Text style={{ fontSize: type.body, fontWeight: '600', color: t.blueDeep }}>{label()}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onDemo}
        style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', marginTop: 8, opacity: pressed ? 0.6 : 1 })}
      >
        <Text style={{ fontSize: type.body, color: t.inkSlate, textAlign: 'center' }}>
          {tr('Just want to see how it works?')}{' '}
          <Text style={{ fontWeight: '600', color: t.blueDeep }}>{tr('Try the demo').replace(/ /g, '\u00a0')}</Text>
        </Text>
      </Pressable>
    </View>
  );
}

const ROOMY = 740;
const ROOMY_LONG_WORDS = 830;
const NARROW = 390;
const BAR_NEEDS_FOR_DEMO = { en: 340, fr: 345, ta: 385 };
const BAR_NEEDS_FOR_NAME = 480;

const INTRO_LINKS = ['trust', 'rooting'];

function Slide({ index, page, roomy, onRole, onDemo, onJump }) {
  const { t, radius, type, fontFamily } = useTheme();
  const key = CHAPTERS[index].key;
  const steps = useRef(STAGES.map(() => new Animated.Value(0))).current;
  const climb = () => Animated.sequence([
    Animated.delay(200),
    Animated.stagger(300, steps.map((step) => Animated.timing(step, {
      toValue: 1,
      duration: DURATION.slow,
      easing: EASE.out,
      useNativeDriver: true,
    }))),
  ]).start();

  return (
    <View style={{ paddingHorizontal: 28, paddingRight: 52, paddingVertical: 12 }}>
      {key === 'welcome' && (
        <View style={{ alignItems: 'center' }}>
          <IntroBrandLockup
            size={roomy ? 80 : 48}
            gap={roomy ? 4 : 2}
            playing={page === index}
            wordStyle={{ fontSize: roomy ? 26 : 18 }}
          />
          <Text style={{ fontFamily: fontFamily.display, fontSize: 34, color: t.ink, letterSpacing: -0.7, lineHeight: 38, textAlign: 'center', marginTop: roomy ? 16 : 10, marginBottom: 16 }}>
            {emphasize(tr('It takes *two* To Win.'), { fontFamily: fontFamily.displayItalic })}
          </Text>
          <Text style={{ fontSize: 16, fontWeight: '500', color: t.inkSlate, textAlign: 'center', marginBottom: 12 }}>
            {emphasize(tr('Connecting generations, building *trust*.'), { color: t.trustGold, fontWeight: '600' })}
          </Text>
          <Text style={{ fontSize: type.body, color: t.ink2, lineHeight: 22, textAlign: 'center' }}>
            {emphasize(COPY.welcome.body, (i) => ({
              accessibilityRole: 'link',
              onPress: () => onJump(INTRO_LINKS[i]),
              onKeyDown: (e) => { if (e.key === 'Enter') onJump(INTRO_LINKS[i]); },
              style: { color: t.trustGold, fontWeight: '600', textDecorationLine: 'underline' },
            }))}
          </Text>
          {/* First thing a newcomer can do: pick the language the rest is told in. */}
          <RoleDoors onRole={onRole} onDemo={onDemo} />
          <LanguagePicker variant="inline" style={{ marginTop: 20 }} />
        </View>
      )}

      {key === 'trust' && (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12 }}>
            <TrustShell size={26} strokeWidth={1.6} color={t.trustGold} />
            <Text style={{ flexShrink: 1, fontFamily: fontFamily.display, fontSize: 27, color: t.trustGold, letterSpacing: -0.5, lineHeight: 32 }}>
              {tr('Trust Score')}
            </Text>
          </View>
          <Lead>{COPY.trust.lead}</Lead>
          <View style={{ gap: 8, marginBottom: 12 }}>
            <MiniCard title={COPY.trust.cards[0].title} badge={COPY.trust.cards[0].badge} Icon={BadgeCheck}>
              {COPY.trust.cards[0].body}
            </MiniCard>
            <MiniCard title={COPY.trust.cards[1].title} badge={COPY.trust.cards[1].badge} Icon={TrendingUp}>
              {COPY.trust.cards[1].body}
            </MiniCard>
            <MiniCard title={COPY.trust.cards[2].title} badge={COPY.trust.cards[2].badge} stars Icon={Star}>
              {COPY.trust.cards[2].body}
            </MiniCard>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: t.canvas, borderWidth: 1, borderColor: t.border, borderRadius: radius.input, paddingVertical: 8 }}>
            <Text style={{ fontSize: type.meta, fontWeight: '500', color: t.inkSlate }}>{COPY.trust.total.formula}</Text>
            <Text style={{ fontFamily: fontFamily.display, fontSize: 22, color: t.trustGold }}>{COPY.trust.total.score}</Text>
            <Text style={{ fontSize: type.meta, color: t.inkSlate }}>{COPY.trust.total.caption}</Text>
          </View>
        </View>
      )}

      {key === 'rooting' && (
        <View>
          {roomy ? (
            <View style={{ alignItems: 'center', marginBottom: 12 }}>
              <LogoStage act="trust" size={96} ready={page > 0} playing={page === index} onPlay={climb}>
                <TortoiseMark size={96} />
              </LogoStage>
            </View>
          ) : null}
          <Text style={{ fontFamily: fontFamily.display, fontSize: 18, color: t.inkSlate, lineHeight: 24, textAlign: 'center', marginBottom: 4 }}>
            {COPY.rooting.motto}
          </Text>
          <Title>
            {emphasize(tr('Rooting (*Trust* Ladder): how trust grows'), { color: t.trustGold })}
          </Title>
          <Lead>{COPY.rooting.lead}</Lead>
          <View style={{ alignSelf: 'center', marginBottom: 12 }}>
            {STAGES.map((s, i) => {
              const isGoal = i === STAGES.length - 1;
              const Icon = STAGE_ICONS[i];
              return (
                <View key={s} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ width: 34, alignItems: 'center' }}>
                    <Animated.View
                      style={{
                        transform: [{ scale: steps[i].interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1.14, 1] }) }],
                        width: isGoal ? 34 : 28,
                        height: isGoal ? 34 : 28,
                        borderRadius: radius.pill,
                        backgroundColor: isGoal ? t.canvas : t.greenTint,
                        borderWidth: 1.5,
                        borderColor: t.trustGold,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isGoal ? <TortoiseMark size={20} /> : <Icon size={13} strokeWidth={2.2} color={t.inkSlate} />}
                    </Animated.View>
                    {!isGoal ? <View style={{ flex: 1, width: 1.5, minHeight: 8, backgroundColor: t.trustGold }} /> : null}
                  </View>
                  <View style={{ flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2, paddingBottom: isGoal ? 0 : 9, minHeight: isGoal ? 34 : 28 }}>
                    <Text
                      style={
                        isGoal
                          ? { fontFamily: fontFamily.display, fontSize: 17, color: t.ink }
                          : { fontSize: type.body, fontWeight: '500', color: t.ink }
                      }
                    >
                      {tr(s)}
                    </Text>
                    <View style={{ flexDirection: 'row', backgroundColor: t.greenTint, borderWidth: 1, borderColor: t.greenLine, borderRadius: radius.pill, paddingVertical: 1, paddingHorizontal: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: t.trustGold }}>+1</Text>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: t.inkSlate }}>{' '}{tr('trust score')}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
          <NoteBox>{COPY.rooting.note}</NoteBox>
        </View>
      )}

      {/* Family stays close (web 15046a5): the elder is always in charge. */}
      {key === 'family' && (
        <View>
          <Title>{COPY.family.title}</Title>
          <Lead>{COPY.family.lead}</Lead>
          <View style={{ gap: 8, marginBottom: 12 }}>
            {COPY.family.cards.map((card, i) => (
              <MiniCard key={card.title} title={card.title} Icon={[Eye, Bell, Users][i]}>
                {card.body}
              </MiniCard>
            ))}
          </View>
          <NoteBox>{COPY.family.note}</NoteBox>
        </View>
      )}

    </View>
  );
}

export default function Landing() {
  const { t, type, lang } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  // The finger drives the feet: raw scroll offset, mapped below into the
  // rail's 0..1 walk. Direct manipulation, so going back glides exactly like
  // going forward, and there is no per-page tween to restart or stutter.
  const scrollY = useRef(new Animated.Value(0)).current;
  // Which way the head points: 1 = down (walking on with the story),
  // 0 = up (walking back, or arrived at the end, the mark's natural pose).
  const facing = useRef(new Animated.Value(1)).current;
  const pager = useRef(null);

  const topBar = insets.top + 44;
  const slideH = height - topBar;
  const roomy = slideH / fontScale >= (lang !== 'en' && width < NARROW ? ROOMY_LONG_WORDS : ROOMY);
  const barRoom = width / fontScale;
  const tightBar = lang !== 'en' && barRoom < BAR_NEEDS_FOR_NAME;
  const barSlop = tightBar ? { top: 8, bottom: 8, left: 2, right: 2 } : { top: 8, bottom: 8, left: 8, right: 8 };
  const last = CHAPTERS.length - 1;
  const walk = scrollY.interpolate({
    inputRange: [0, Math.max(1, slideH * last)],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const go = async (href) => {
    await markOnboarded();
    router.replace(href);
  };

  // The settled page: number, dots and the head-turn change once per arrival,
  // not at the mid-point of a drag (the number used to flip early and could
  // jitter when a slow drag hovered near halfway). Native fires this from
  // onMomentumScrollEnd; react-native-web never emits momentum events (its
  // ScrollViewBase only dispatches onScroll), so the web keeps calling it
  // from the scroll listener like before.
  const onPage = (e) => settle(Math.min(last, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / slideH))));

  const jumpTo = (key) => {
    const i = CHAPTERS.findIndex((c) => c.key === key);
    pager.current?.scrollToOffset({ offset: slideH * i, animated: !reduced });
    if (Platform.OS !== 'web') settle(i);
  };

  const settle = (i) => {
    if (i === index) return;
    // Turn the head to face the way it walks: down when the story moves on,
    // up when the person walks back, and up on arrival at the end (the
    // original "head-up on arrival" pose).
    const headUp = i === last || i < index;
    setIndex(i);
    if (reduced) facing.setValue(headUp ? 0 : 1);
    else {
      Animated.timing(facing, {
        toValue: headUp ? 0 : 1,
        duration: DURATION.base,
        easing: EASE.out,
        useNativeDriver: true, // transform-only (rotate) — UI thread
      }).start();
    }
  };

  const RAIL_H = slideH * 0.55;

  return (
    <View style={{ flex: 1, backgroundColor: t.surface }}>
      {/* Top bar: quiet brand + a Log in escape for returning users */}
      <View
        style={{
          paddingTop: insets.top,
          height: topBar,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TortoiseMark size={24} />
          {tightBar ? null : (
            <Text style={{ fontSize: type.wordmark, fontWeight: '600', color: t.greenDeep, letterSpacing: -0.4 }}>{tr('Towinly')}</Text>
          )}
        </View>
        {/* gap 24, not 16: the two 8pt side slops eat 16 between them, and
            these are different destinations — 8dp of inert space has to survive. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: tightBar ? 12 : 24 }}>
          {/* Join (rulebook: a 7-step walk always offers the way out for a
              NEW person — Log in alone routed them to the wrong door). It was
              labelled "Skip", which hid that this is the door to sign up. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Join Towinly')}
            onPress={() => go('/(auth)/register')}
            hitSlop={barSlop}
            style={({ pressed }) => ({
              opacity: pressed ? 0.6 : 1,
              // A real 44pt box. These two are the only ways out of the
              // story, and the web build drops hitSlop, so padding alone
              // left them at about 38pt there (DEEP-08).
              minHeight: 44,
              justifyContent: 'center',
              paddingHorizontal: 4,
            })}
          >
            <Text style={{ fontSize: type.body, fontWeight: '600', color: t.blueDeep }}>{tr('Join')}</Text>
          </Pressable>
          {barRoom >= BAR_NEEDS_FOR_DEMO[lang] ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Demo')}
              onPress={() => go('/(auth)/login')}
              hitSlop={barSlop}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 })}
            >
              <Text style={{ fontSize: type.body, fontWeight: '600', color: t.blueDeep }}>{tr('Demo')}</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Log in')}
            onPress={() => go('/(auth)/login')}
            hitSlop={barSlop}
            style={({ pressed }) => ({
              opacity: pressed ? 0.6 : 1,
              // A real 44pt box. These two are the only ways out of the
              // story, and the web build drops hitSlop, so padding alone
              // left them at about 38pt there (DEEP-08).
              minHeight: 44,
              justifyContent: 'center',
              paddingHorizontal: 4,
            })}
          >
            <Text style={{ fontSize: type.body, fontWeight: '600', color: t.blueDeep }}>{tr('Log in')}</Text>
          </Pressable>
        </View>
      </View>

      {/* Animated.FlatList: the native-driver scroll stream (scrollY) only
          attaches to an Animated component. */}
      <Animated.FlatList
        ref={pager}
        testID="landing-pager"
        data={CHAPTERS}
        keyExtractor={(c) => String(c.n)}
        renderItem={({ index: i }) => (
          <View style={{ height: slideH }}>
            {/* Each fixed-height page scrolls internally when OS text scaling
                makes its content taller than the page — otherwise the story
                clips with no way to read it. When content fits (the common
                case), bounces=false means the gesture falls through to the
                pager unchanged. */}
            <ScrollView
              contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
              showsVerticalScrollIndicator={false}
              bounces={false}
              nestedScrollEnabled
            >
              <Slide
                index={i}
                page={index}
                roomy={roomy}
                onRole={(role) => go({ pathname: '/(auth)/create-account', params: { role } })}
                onDemo={() => go('/(auth)/login')}
                onJump={jumpTo}
              />
            </ScrollView>
            {i === last ? (
              <View style={{ paddingHorizontal: 28, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
                {/* The end of a first-run story is read by somebody who has
                    no account yet, so it opens account creation. It used to
                    say "Start" and land on the login form, which is a door
                    they have no key to. Returning people still have the Log in
                    link in the top bar, where it has always been. */}
                <Button title={tr('Create my account')} onPress={() => go('/(auth)/register')} />
              </View>
            ) : null}
          </View>
        )}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        // scrollY tracks the finger on the UI thread (native driver); the web
        // has no native driver and no momentum events, so it takes the JS
        // path and drives the page bookkeeping from the same scroll stream.
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          Platform.OS === 'web'
            ? { useNativeDriver: false, listener: onPage }
            : { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onPage}
        getItemLayout={(_, i) => ({ length: slideH, offset: slideH * i, index: i })}
      />

      {/* Journey rail — walked line + dots + the tortoise walking down */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', right: 14, top: topBar + (slideH - RAIL_H) / 2, height: RAIL_H, width: 30, alignItems: 'center' }}
      >
        <View style={{ position: 'absolute', top: 0, bottom: 0, width: 2, borderRadius: 1, backgroundColor: t.inputLine }} />
        {/* Walked line: a full-height bar scaled from its top edge —
            transform/opacity only, so the tween runs on the UI thread. */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            width: 2,
            height: RAIL_H,
            borderRadius: 1,
            backgroundColor: t.blue,
            transformOrigin: 'top',
            transform: [{ scaleY: walk }],
          }}
        />
        {CHAPTERS.map((c, i) => (
          <View
            key={c.n}
            style={{
              position: 'absolute',
              top: `${(i / last) * 100}%`,
              marginTop: -4,
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: i < index ? t.blue : t.inputLine,
              opacity: i === index ? 0 : 1, // the tortoise sits on the active dot
            }}
          />
        ))}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            marginTop: -13,
            transform: [
              { translateY: walk.interpolate({ inputRange: [0, 1], outputRange: [0, RAIL_H] }) },
              // The head turns to face the walk: down while the story moves
              // on, up when walking back, up on arrival (its natural pose).
              { rotate: facing.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) },
            ],
          }}
        >
          <TortoiseMark size={26} />
        </Animated.View>
        <Text
          maxFontSizeMultiplier={fontScaleCaps.body}
          style={{
            position: 'absolute',
            bottom: -30,
            width: 58,
            textAlign: 'center',
            fontSize: type.caption,
            fontWeight: '600',
            color: t.inkSlate,
            fontVariant: ['tabular-nums'],
          }}
        >
          {/* Derived, never hard-coded — the story grew to 7 chapters and the
              fixed "/06" printed 07/06 (rulebook pass). */}
          {String(index + 1).padStart(2, '0')}/{String(CHAPTERS.length).padStart(2, '0')}
        </Text>
      </View>
    </View>
  );
}
