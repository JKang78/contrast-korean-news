#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!supabaseUrl || !supabaseKey) throw new Error('Set the Supabase URL and client key before checking articles.')

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkArticles() {
  try {
    console.log('Fetching recent articles...\n')
    
    const { data, error, count } = await supabase
      .from('articles')
      .select('*', { count: 'exact' })
      .order('published_at', { ascending: false })
      .limit(10)
    
    if (error) {
      console.error('Error fetching articles:', error)
      return
    }
    
    console.log(`Total articles in database: ${count}\n`)
    console.log('Latest 10 articles:')
    console.log('---')
    
    if (data && data.length > 0) {
      data.forEach((article, i) => {
        console.log(`${i + 1}. "${article.title}"`)
        console.log(`   Source: ${article.source_id}`)
        console.log(`   Published: ${article.published_at}`)
        console.log(`   Topic: ${article.topic || 'N/A'}`)
        console.log(`   Bias: ${article.bias || 'unknown'}`)
        console.log(`   Ideology Score: ${article.score || 'N/A'}`)
        console.log('')
      })
    } else {
      console.log('No articles found in database yet.')
    }
    
  } catch (error) {
    console.error('Error:', error)
  }
}

checkArticles()
