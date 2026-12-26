// DateField — a date of birth chosen with the phone's own date picker (native
// controls first, owner rule 2026-08-17). The picker module has shipped in the
// app since build 25 (commit 18a25de) with no screen wired; this is that screen.
//
//   iOS      tap the row: the native date wheel opens under it; tap again (Done)
//   Android  tap the row: the system calendar dialog opens
//   web      the forgiving typed field stays (the picker has no web version)
//
// The value in and out is the same 'YYYY-MM-DD' string the typed field
// produced, so the screen's save path (parseFlexibleDate) is unchanged.
import { forwardRef, memo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import FieldMessage from './FieldMessage';
import Input from './Input';
import { parseFlexibleDate } from '../../lib/flexibleDate';
import { useTheme } from '../../theme/ThemeContext';
import { dateLocale, tr } from '../../i18n';

// Where the wheel starts when nothing is chosen yet; any year works, the
// person scrolls from here.
const START_DATE = new Date(1960, 0, 1);

const pad = (n) => String(n).padStart(2, '0');
const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromValue = (value) => {
  const iso = parseFlexibleDate(value)?.value;
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

// memo'd like Input: the parent passes stable handlers, so typing in another
// field never re-renders this row (DEEP-38).
export default memo(forwardRef(function DateField(
  { label, value, onChange, error, helper, webHelper, style },
  ref
) {
  const { t, mode, type, spacing, radius, fontScaleCaps, pressRipple } = useTheme();
  const [open, setOpen] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <Input
        ref={ref}
        label={label}
        value={value}
        onChangeText={onChange}
        error={error}
        helper={webHelper ?? helper}
        autoCapitalize="none"
        style={style}
      />
    );
  }

  const date = fromValue(value);
  const shown = date
    ? date.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' })
    : tr('Choose');
  const pick = (event, picked) => {
    if (event?.type === 'set' && picked) onChange(toIso(picked));
  };
  const onPress = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: date ?? START_DATE, mode: 'date', maximumDate: new Date(), onChange: pick });
      return;
    }
    // Done with the wheel untouched keeps the day it is showing.
    if (open && !date) onChange(toIso(START_DATE));
    setOpen((o) => !o);
  };

  return (
    <View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${shown}`}
        aria-expanded={open}
        onPress={onPress}
        android_ripple={pressRipple}
        style={({ pressed }) => ({
          minHeight: 44,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing[3],
          paddingHorizontal: spacing[3],
          // Same field look as Input: canvas fill, the field line, input radius.
          borderRadius: radius.input,
          borderWidth: 1,
          borderColor: error ? t.redError : t.fieldLine,
          backgroundColor: t.canvas,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text maxFontSizeMultiplier={fontScaleCaps.body} style={{ fontSize: type.body, color: t.ink }}>{label}</Text>
        <Text maxFontSizeMultiplier={fontScaleCaps.body} style={{ fontSize: type.body, color: open || !date ? t.blueDeep : t.ink, fontWeight: open ? '600' : '400' }}>
          {open ? tr('Done') : shown}
        </Text>
      </Pressable>
      {open ? (
        <DateTimePicker
          testID="date-field-picker"
          value={date ?? START_DATE}
          mode="date"
          display="spinner"
          // The app pins iOS to light, so the wheel would draw dark text on
          // the page in the app's own night mode; follow the app instead.
          themeVariant={mode === 'dark' ? 'dark' : 'light'}
          maximumDate={new Date()}
          onChange={pick}
        />
      ) : null}
      <FieldMessage error={error} helper={helper} />
    </View>
  );
}));
