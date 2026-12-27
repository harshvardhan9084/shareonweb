'use client'

// Gitignore Generator — builds a .gitignore file by combining curated
// templates for common languages, frameworks, and tools. All template data
// lives in this component and is assembled locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const TEMPLATES: Record<string, string> = {
  Node: `# Node.js\nnode_modules/\nnpm-debug.log*\nyarn-debug.log*\nyarn-error.log*\n.env\n.env.local\n.env.*.local\n`,
  Python: `# Python\n__pycache__/\n*.py[cod]\n*$py.class\n*.so\n.Python/\nenv/\nvenv/\n.venv/\n.idea/\n.vscode/\n*.egg-info/\n.eggs/\nbuild/\ndist/\n`,
  React: `# React\n/node_modules\n/build\n.env\n.env.local\n.env.*.local\nnpm-debug.log*\nyarn-debug.log*\nyarn-error.log*\n`,
  macOS: `# macOS\n.DS_Store\n.AppleDouble\n.LSOverride\n._.DS_Store\n**/.DS_Store\n**/.AppleDouble\n**/.LSOverride\n**/._.DS_Store\n`,
  Windows: `# Windows\nThumbs.db\nDesktop.ini\n$RECYCLE.BIN/\n*.lnk\n`,
  Linux: `# Linux\n*~\n*.swp\n*.tmp\n`,
  VisualStudioCode: `# Visual Studio Code\n.vscode/*\n!.vscode/settings.json\n!.vscode/tasks.json\n!.vscode/launch.json\n!.vscode/extensions.json\n*.code-workspace\n`,
  JetBrains: `# JetBrains IDEs\n.idea/\n*.iml\n*.ipr\n*.iws\n`,
  Git: `# Git\n.git/\n.gitignore\n!.gitignore\n`,
  Docker: `# Docker\nDockerfile\ndocker-compose.yml\ndocker-compose.yaml\n.dockerignore\n`,
  Java: `# Java\n*.class\n*.jar\n*.war\n*.ear\ntarget/\nbuild/\n.gradle/\n`,
  Ruby: `# Ruby\n*.gem\n.bundle/\nGemfile.lock\nvendor/bundle/\n`,
  Go: `# Go\n*.exe\n*.exe~\n*.dll\n*.so\n*.dylib\n*.test\n*.out\n`,
  Rust: `# Rust\ntarget/\n**/*.rs.bk\nCargo.lock\n`,
  PHP: `# PHP\nvendor/\ncomposer.lock\n.phpunit.result.cache\n`,
  Swift: `# Swift\n.build/\nDerivedData/\n*.xcodeproj/\n*.xcworkspace/\n`,
  Kotlin: `# Kotlin\n.gradle/\nbuild/\n*.iml\n.idea/\n`,
  CSharp: `# C#\nbin/\nobj/\n*.user\n*.suo\n*.userprefs\n`,
  Rails: `# Rails\nlog/\ntmp/\npublic/assets/\nstorage/\n.env\n.env.*\n`,
  WordPress: `# WordPress\nwp-content/uploads/\nwp-content/cache/\n*.sql\n*.sql.gz\n`,
  SublimeText: `# Sublime Text\n*.sublime-project\n*.sublime-workspace\n`,
  Vim: `# Vim\n*.swp\n*.swo\n*~\n.netrwhist\n`,
  Emacs: `# Emacs\n*~\n#*#\n.#*\n`,
  VisualStudio: `# Visual Studio\n.vs/\n*.user\n*.suo\n*.userprefs\n*.ncb\n*.sdf\n*.opensdf\n*.cachefile\n`,
  Xcode: `# Xcode\nbuild/\nDerivedData/\n*.xcworkspace/\n*.xcodeproj/\n`,
  Android: `# Android\n.gradle/\nbuild/\n*.apk\n*.aab\n*.keystore\nlocal.properties\n`,
  iOS: `# iOS\nbuild/\nDerivedData/\n*.xcodeproj/\n*.xcworkspace/\n`,
  Laravel: `# Laravel\nvendor/\nnode_modules/\n.env\n.env.*\nstorage/\npublic/storage/\n`,
  Django: `# Django\n*.log\n*.pot\n*.pyc\n__pycache__/\nstaticfiles/\nmedia/\n`,
  Flask: `# Flask\ninstance/\n.webassets-cache/\n.env\n.env.*\n`,
  Express: `# Express\nnode_modules/\nnpm-debug.log*\nyarn-debug.log*\nyarn-error.log*\n.env\n.env.local\n.env.*.local\n`,
  Nextjs: `# Next.js\n.next/\nout/\nbuild/\nnode_modules/\n.env\n.env.local\n.env.*.local\n`,
  Vue: `# Vue\nnode_modules/\ndist/\n.env\n.env.local\n.env.*.local\n`,
  Angular: `# Angular\nnode_modules/\ndist/\n*.log\n.env\n.env.local\n.env.*.local\n`,
  Svelte: `# Svelte\nnode_modules/\n/build/\n.env\n.env.local\n.env.*.local\n`,
  Vite: `# Vite\nnode_modules/\ndist/\n*.local\n`,
  Webpack: `# Webpack\nnode_modules/\ndist/\n*.tsbuildinfo\n`,
  Babel: `# Babel\nnode_modules/\ndist/\n*.tsbuildinfo\n`,
  TypeScript: `# TypeScript\n*.tsbuildinfo\n.next/\nnode_modules/\n`,
  JavaScript: `# JavaScript\nnode_modules/\nnpm-debug.log*\nyarn-debug.log*\nyarn-error.log*\n`,
  HTML: `# HTML\n*.html\n*.htm\n*.xhtml\n`,
  CSS: `# CSS\n*.css\n*.min.css\n*.map\n`,
  Sass: `# Sass\n*.sass\n*.scss\n*.css.map\n`,
  Less: `# Less\n*.less\n*.css.map\n`,
  GraphQL: `# GraphQL\n*.graphql\n*.gql\n`,
  SQL: `# SQL\n*.sql\n*.sql.gz\n`,
  Markdown: `# Markdown\n*.md\n*.markdown\n`,
  YAML: `# YAML\n*.yml\n*.yaml\n`,
  JSON: `# JSON\n*.json\n*.json5\n`,
  XML: `# XML\n*.xml\n*.xsd\n*.xsl\n`,
  TOML: `# TOML\n*.toml\n`,
  CSV: `# CSV\n*.csv\n`,
  PDF: `# PDF\n*.pdf\n`,
  Images: `# Images\n*.png\n*.jpg\n*.jpeg\n*.gif\n*.svg\n*.webp\n`,
  Audio: `# Audio\n*.mp3\n*.wav\n*.ogg\n*.flac\n`,
  Video: `# Video\n*.mp4\n*.avi\n*.mov\n*.mkv\n`,
  Archives: `# Archives\n*.zip\n*.tar.gz\n*.rar\n*.7z\n`,
  Fonts: `# Fonts\n*.ttf\n*.otf\n*.woff\n*.woff2\n`,
  Documents: `# Documents\n*.doc\n*.docx\n*.xls\n*.xlsx\n*.ppt\n*.pptx\n*.odt\n*.ods\n*.odp\n`,
  Email: `# Email\n*.eml\n*.msg\n`,
  Security: `# Security\n*.pem\n*.key\n*.crt\n*.csr\n*.p12\n*.pfx\n`,
  Logs: `# Logs\n*.log\n*.log.*\n`,
  Temp: `# Temp\n*.tmp\n*.temp\n*~\n`,
  Cache: `# Cache\n.cache/\n*.cache\n`,
  Backup: `# Backup\n*.bak\n*.backup\n*.orig\n`,
  IDE: `# IDE\n.idea/\n.vscode/\n*.iml\n*.suo\n*.user\n*.userprefs\n`,
  OS: `# OS\n.DS_Store\nThumbs.db\nDesktop.ini\n`,
  Cloud: `# Cloud\n.env\n.env.*\n*.pem\n*.key\n`,
  Database: `# Database\n*.sql\n*.sql.gz\n*.db\n*.sqlite\n*.sqlite3\n`,
  Testing: `# Testing\ncoverage/\n.nyc_output/\n*.lcov\n`,
  CI: `# CI\n.circleci/\n.github/\n.gitlab-ci.yml\n`,
  Editor: `# Editor\n.vscode/\n.idea/\n*.swp\n*.swo\n*~\n`,
  VCS: `# VCS\n.svn/\n.hg/\n.git/\n`,
  Misc: `# Misc\n*.tmp\n*.temp\n*~\n*.bak\n*.backup\n*.orig\n`,
}

const DEFAULTS = {
  selected: Object.keys(TEMPLATES).slice(0, 3),
  search: '',
}

export function GitignoreGeneratorTool() {
  const [settings, set] = useToolSettings('gitignore-generator', DEFAULTS)
  const [search, setSearch] = useState('')

  const filteredTemplates = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return Object.keys(TEMPLATES)
    return Object.keys(TEMPLATES).filter((name) =>
      name.toLowerCase().includes(q)
    )
  }, [search])

  const output = useMemo(() => {
    const parts = settings.selected.map((name: string) => TEMPLATES[name])
    return parts.join('\n')
  }, [settings.selected])

  const toggleTemplate = useCallback((name: string) => {
    set({
      selected: settings.selected.includes(name)
        ? settings.selected.filter((n: string) => n !== name)
        : [...settings.selected, name],
    })
  }, [set, settings.selected])

  const selectAll = useCallback(() => {
    set({ selected: Object.keys(TEMPLATES) })
  }, [set])

  const clearAll = useCallback(() => {
    set({ selected: [] })
  }, [set])

  const handleCopy = useCallback(async () => {
    if (!output.trim()) {
      toast.error('Select at least one template first.')
      return
    }
    await copyWithFeedback(output)
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output.trim()) {
      toast.error('Select at least one template first.')
      return
    }
    const blob = new Blob([output], { type: 'text/plain' })
    downloadBlob(blob, '.gitignore')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your selections and the generated file never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="gitignore-search">Search templates</Label>
        <Input
          id="gitignore-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search languages and tools…"
          className="min-h-11"
        />
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={selectAll}>
          Select all
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={clearAll}>
          Clear all
        </Button>
        <Badge variant="secondary" className="ml-auto">
          {settings.selected.length} selected
        </Badge>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {filteredTemplates.map((name) => (
          <div
            key={name}
            className="flex items-center gap-2 rounded-md border p-3"
          >
            <Switch
              id={`template-${name}`}
              checked={settings.selected.includes(name)}
              onCheckedChange={() => toggleTemplate(name)}
            />
            <Label htmlFor={`template-${name}`} className="flex-1 cursor-pointer text-sm">
              {name}
            </Label>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="gitignore-output">Preview</Label>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
        <textarea
          id="gitignore-output"
          value={output}
          readOnly
          className="min-h-[200px] w-full rounded-md border bg-background p-3 font-mono text-xs"
        />
      </div>
    </div>
  )
}
