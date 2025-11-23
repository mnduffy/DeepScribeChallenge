<template>
  <div class="app-container">
    <NuxtRouteAnnouncer />

    <h1>Find Related Trials</h1>

    <form @submit.prevent="submitForm" class="transcript-form">
      <label for="transcript">Transcript</label>
      <textarea
        id="transcript"
        v-model="transcript"
        rows="10"
        placeholder="Paste transcript here..."
      ></textarea>

      <div class="actions">
        <button type="submit" :disabled="loading">
          {{ loading ? 'Analyzing...' : 'Analyze' }}
        </button>
      </div>
    </form>

    <div v-if="error" class="error">Error: {{ error }}</div>

    <div v-if="result" class="result">
      <h2>Most Relevant Trials</h2>
      <table
        v-if="Array.isArray(result) && result.length"
        class="results-table"
      >
        <thead>
          <tr>
            <th v-for="col in columns" :key="col">
              {{ col === 'csvUrl' ? 'CSV' : col.toUpperCase() }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in result" :key="idx">
            <td v-for="col in columns" :key="col + '-' + idx">
              <template v-if="col === 'locations'">
                <div v-for="(loc, locIdx) in row[col]" :key="locIdx">
                  <br v-if="locIdx > 0" />
                  <span>{{ loc.facility }}</span>
                  <br />
                  <span>{{
                    `${loc.city}, ${loc.state ? loc.state + ',' : ''} ${loc.country}`
                  }}</span>
                </div>
              </template>
              <template v-else-if="col === 'interventions'">
                <div v-for="(intervention, intrIdx) in row[col]" :key="intrIdx">
                  <br v-if="intrIdx > 0" />
                  <span>{{ intervention.name }}</span>
                </div>
              </template>
              <template v-else-if="col === 'csvUrl'">
                <a v-if="row[col]" :href="row[col]" download
                  >Download full info as CSV</a
                >
                <span v-else>—</span>
              </template>
              <template v-else>
                {{ formatValue(row[col]) }}
              </template>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else-if="Array.isArray(result) && result.length === 0">
        <p>No trials found.</p>
      </div>
      <div v-else>
        <pre>{{ result }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Trial } from '../server/types';

const transcript = ref<string>('');
const result = ref<Trial[] | null>(null);
const loading = ref<boolean>(false);
const error = ref<string | null>(null);

const columns = computed<string[]>(() => {
  const val = result.value;
  if (!Array.isArray(val) || !val.length) return [];
  return Object.keys(val[0] as Record<string, any>);
});

function formatValue(v: any): string {
  if (Array.isArray(v)) return v.map(formatValue).join(', ');
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

async function submitForm() {
  loading.value = true;
  error.value = null;
  result.value = null;
  try {
    const res = await $fetch<{ trials: Trial[] }>('/api/analyzeTranscript', {
      method: 'POST',
      body: { transcript: transcript.value },
    });

    result.value = res.trials ?? null;
  } catch (err: any) {
    error.value = err?.message ?? String(err);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.app-container {
  max-width: 90vw;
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
.actions {
  margin-bottom: 1rem;
}
.error {
  color: #b00020;
}
.result {
  width: 100%;
  overflow-x: scroll;
}
.results-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 0.5rem;
}
.results-table th,
.results-table td {
  border: 1px solid #e1e4e8;
  padding: 0.5rem;
  text-align: left;
  vertical-align: top;
}
.results-table thead th {
  background: #f6f8fa;
}
.result pre {
  background: #f6f8fa;
  padding: 0.75rem;
  white-space: pre-wrap;
}
</style>
