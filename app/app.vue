<template>
  <div class="app-container">
    <NuxtRouteAnnouncer />

    <h1>Analyze Transcript</h1>

    <form @submit.prevent="submitForm" class="transcript-form">
      <label for="transcript">Transcript</label>
      <textarea
        id="transcript"
        v-model="transcript"
        rows="10"
        placeholder="Paste transcript here..."
      />

      <div class="actions">
        <button type="submit" :disabled="loading">
          {{ loading ? 'Analyzing...' : 'Analyze' }}
        </button>
      </div>
    </form>

    <div v-if="error" class="error">Error: {{ error }}</div>

    <div v-if="result" class="result">
      <h2>Analysis Result</h2>
      <pre>{{ result }}</pre>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const transcript = ref('')
const result = ref(null)
const loading = ref(false)
const error = ref(null)

async function submitForm() {
  loading.value = true
  error.value = null
  result.value = null
  try {
    //TODO: can we type this with server api types?
    const res = await $fetch('/api/analyzeTranscript', {
      method: 'POST',
      body: { transcript: transcript.value }
    })
    //TODO: don't allow fallback?
    result.value = res?.analysis ?? res
  } catch (err) {
    error.value = err?.message ?? String(err)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.app-container {
  max-width: 800px;
  margin: 2rem auto;
  padding: 1rem;
}
.transcript-form textarea {
  width: 100%;
  font-family: inherit;
  font-size: 1rem;
  padding: 0.5rem;
  margin-top: 0.25rem;
  margin-bottom: 0.5rem;
}
.actions { margin-bottom: 1rem; }
.error { color: #b00020; }
.result pre { background:#f6f8fa; padding:0.75rem; white-space:pre-wrap; }
</style>
