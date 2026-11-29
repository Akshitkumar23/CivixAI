import os
import re
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent

def test_wave1_components_exist():
    """Verify all Wave 1 Voice-First components exist in the repository."""
    composer = ROOT_DIR / "src" / "components" / "voice" / "WisprFlowComposer.tsx"
    guide = ROOT_DIR / "src" / "components" / "voice" / "WisprFlowGuideModal.tsx"
    read_aloud = ROOT_DIR / "src" / "components" / "voice" / "ReadAloudButton.tsx"

    assert composer.exists(), "WisprFlowComposer.tsx must exist"
    assert guide.exists(), "WisprFlowGuideModal.tsx must exist"
    assert read_aloud.exists(), "ReadAloudButton.tsx must exist"

def test_wispr_flow_composer_contract():
    """Verify WisprFlowComposer adheres strictly to the documented Wispr Flow Android 13+ standard."""
    composer_content = (ROOT_DIR / "src" / "components" / "voice" / "WisprFlowComposer.tsx").read_text(encoding="utf-8")

    # Must use standard HTML textarea for native floating bubble focus
    assert "<textarea" in composer_content, "Must use standard HTML textarea"
    # Must NOT claim fake programmatic activation of Wispr Flow
    assert "activateWisprFlow" not in composer_content, "Must not claim programmatic activation of Wispr Flow"
    assert "startDictation" not in composer_content or "SpeechRecognition" not in composer_content, "Must not build competing STT"
    # Must allow review & edit before sending
    assert "Review & Edit" in composer_content or "Review" in composer_content, "Must provide editable review state"
    assert "SAMPLE_PROMPTS" in composer_content, "Must provide sample citizen prompts for immediate testing"

def test_wispr_flow_guide_modal_contract():
    """Verify Wispr Flow guidance documents Android 13+, permissions, and privacy guarantees."""
    guide_content = (ROOT_DIR / "src" / "components" / "voice" / "WisprFlowGuideModal.tsx").read_text(encoding="utf-8")

    assert "Android 13+" in guide_content, "Must mention Android 13+ requirement"
    assert "Microphone" in guide_content, "Must document Microphone permission"
    assert "Display over other apps" in guide_content or "फ़्लोटिंग बबल" in guide_content, "Must document overlay permission"
    assert "Accessibility" in guide_content, "Must document Accessibility service"
    assert "Hinglish" in guide_content, "Must document Hinglish selection"
    # Privacy rule: never ask for Aadhaar or OTP
    assert "आधार" in guide_content or "Aadhaar" in guide_content, "Must state privacy policy (no Aadhaar/bank credentials)"

def test_read_aloud_speech_synthesis_contract():
    """Verify ReadAloudButton uses native SpeechSynthesis and handles hi-IN and en-IN."""
    read_aloud_content = (ROOT_DIR / "src" / "components" / "voice" / "ReadAloudButton.tsx").read_text(encoding="utf-8")

    assert "speechSynthesis" in read_aloud_content, "Must use window.speechSynthesis"
    assert "hi-IN" in read_aloud_content, "Must support hi-IN voice"
    assert "en-IN" in read_aloud_content, "Must support en-IN voice"
    assert "cancel()" in read_aloud_content, "Must provide stop/cancel capability"
    assert "pause()" in read_aloud_content, "Must provide pause capability"
    assert "resume()" in read_aloud_content, "Must provide resume capability"

def test_hero_and_chatbot_integration():
    """Verify HeroSection and Chatbot integrate the Voice-First composer and ReadAloudButton."""
    hero_content = (ROOT_DIR / "src" / "components" / "landing" / "HeroSection.tsx").read_text(encoding="utf-8")
    chatbot_content = (ROOT_DIR / "src" / "components" / "Chatbot.tsx").read_text(encoding="utf-8")
    card_content = (ROOT_DIR / "src" / "components" / "RecommendationCard.tsx").read_text(encoding="utf-8")

    assert "WisprFlowComposer" in hero_content, "HeroSection must embed WisprFlowComposer"
    assert "ReadAloudButton" in chatbot_content, "Chatbot must embed ReadAloudButton on bot messages"
    assert "ReadAloudButton" in card_content, "RecommendationCard must embed ReadAloudButton"
    assert "civix:open-voice-chat" in chatbot_content, "Chatbot must listen for civix:open-voice-chat event"
