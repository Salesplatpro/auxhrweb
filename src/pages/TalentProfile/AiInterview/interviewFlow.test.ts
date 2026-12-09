import { describe, expect, it } from 'vitest'

import {
  chooseRecordingMimeType,
  elapsedSince,
  extensionFor,
  formatClock,
  isRecordingLimitReached,
  mediaErrorMessage,
  nextUnansweredIndex,
  pickVoice,
  RECORDING_LIMIT_SECONDS,
  replaysLeft,
  secondsLeft,
  uploadPercent,
  uploadTypeFor,
} from './interviewFlow'

describe('interviewFlow', () => {
  it('gives the two-minute limit for one answer', () => {
    expect(RECORDING_LIMIT_SECONDS).toBe(120)
    expect(secondsLeft(0)).toBe(120)
    expect(secondsLeft(45)).toBe(75)
    expect(secondsLeft(500)).toBe(0)
  })

  it('stops an answer exactly at the limit', () => {
    expect(isRecordingLimitReached(119)).toBe(false)
    expect(isRecordingLimitReached(120)).toBe(true)
  })

  it('finds the first question still without an answer', () => {
    expect(nextUnansweredIndex([])).toBe(-1)
    expect(nextUnansweredIndex([true, true])).toBe(-1)
    expect(nextUnansweredIndex([true, false, true])).toBe(1)
    expect(nextUnansweredIndex([false, true])).toBe(0)
  })

  it('picks a Nigerian voice, then a British one, then any English one', () => {
    const voice = (lang: string, localService = true) => ({
      lang,
      localService,
    })
    const us = voice('en-US')
    const gb = voice('en_GB')
    const onlineGb = voice('en-GB', false)
    const ng = voice('en-NG', false)

    expect(pickVoice([us, onlineGb, gb, ng])).toBe(ng)
    expect(pickVoice([us, onlineGb, gb])).toBe(gb)
    expect(pickVoice([voice('fr-FR'), us])).toBe(us)
    expect(pickVoice([voice('fr-FR')])).toBeUndefined()
  })

  it('formats seconds as a clock', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(65)).toBe('1:05')
    expect(formatClock(120)).toBe('2:00')
  })

  it('turns bytes sent into a whole percent that never leaves 0 to 100', () => {
    expect(uploadPercent(0, 200)).toBe(0)
    expect(uploadPercent(50, 200)).toBe(25)
    expect(uploadPercent(300, 200)).toBe(100)
    expect(uploadPercent(10, 0)).toBe(0)
  })

  it('asks for video only when the interview is audio and video, and never audio for a video stream', () => {
    const supported = (type: string) =>
      type === 'video/webm' || type === 'audio/webm'
    expect(chooseRecordingMimeType('audio_video', supported)).toBe('video/webm')
    expect(chooseRecordingMimeType('audio', supported)).toBe('audio/webm')
    expect(chooseRecordingMimeType('audio', () => false)).toBe('')
    const safari = (type: string) => type.endsWith('mp4')
    expect(chooseRecordingMimeType('audio_video', safari)).toBe('video/mp4')
    expect(chooseRecordingMimeType('audio', safari)).toBe('audio/mp4')
    const audioOnly = (type: string) => type.startsWith('audio/')
    expect(chooseRecordingMimeType('audio_video', audioOnly)).toBe('')
  })

  it('allows two replays of each question', () => {
    expect(replaysLeft(0)).toBe(2)
    expect(replaysLeft(1)).toBe(1)
    expect(replaysLeft(2)).toBe(0)
    expect(replaysLeft(5)).toBe(0)
  })

  it('uploads recordings under their plain media type', () => {
    expect(uploadTypeFor('video/webm;codecs=vp8,opus')).toBe('video/webm')
    expect(uploadTypeFor('video/x-matroska;codecs=avc1,opus')).toBe(
      'video/x-matroska',
    )
    expect(uploadTypeFor('audio/webm;codecs=opus')).toBe('audio/webm')
    expect(uploadTypeFor('video/mp4')).toBe('video/mp4')
  })

  it('counts elapsed time from the start, not from timer ticks', () => {
    expect(elapsedSince(1_000, 1_000)).toBe(0)
    expect(elapsedSince(1_000, 121_500)).toBe(120)
    expect(elapsedSince(5_000, 1_000)).toBe(0)
  })

  it('names the file after its real type', () => {
    expect(extensionFor('video/mp4')).toBe('mp4')
    expect(extensionFor('audio/ogg;codecs=opus')).toBe('ogg')
    expect(extensionFor('video/webm;codecs=vp8,opus')).toBe('webm')
  })

  it('tells camera and microphone problems apart', () => {
    const named = (name: string) => Object.assign(new Error('x'), { name })
    expect(mediaErrorMessage(named('NotAllowedError'))).toMatch(/Allow/)
    expect(mediaErrorMessage(named('NotFoundError'))).toMatch(/couldn’t find/)
    expect(mediaErrorMessage(named('NotReadableError'))).toMatch(/Another app/)
    expect(mediaErrorMessage(null)).toMatch(/Chrome or Safari/)
  })
})
