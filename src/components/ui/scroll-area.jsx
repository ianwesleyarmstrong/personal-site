import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area"
import { cn } from "cn"

function ScrollArea({
  className,
  viewportClassName,
  contentClassName,
  scrollbarClassName,
  children,
  ...props
}) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className={cn(
          "size-full overscroll-contain outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          viewportClassName
        )}
        style={{ overflowX: "hidden" }}
      >
        <ScrollAreaPrimitive.Content
          data-slot="scroll-area-content"
          className={cn("w-full", contentClassName)}
          style={{ minWidth: 0 }}
        >
          {children}
        </ScrollAreaPrimitive.Content>
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar className={scrollbarClassName} />
      <ScrollAreaPrimitive.Corner data-slot="scroll-area-corner" />
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        "group/scrollbar flex touch-none select-none transition-colors data-[orientation=vertical]:w-3 data-[orientation=vertical]:py-1 data-[orientation=vertical]:pl-0.5 data-[orientation=vertical]:pr-1.5 data-[orientation=horizontal]:h-3 data-[orientation=horizontal]:px-1 data-[orientation=horizontal]:pt-0.5 data-[orientation=horizontal]:pb-1.5",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.Thumb
        data-slot="scroll-area-thumb"
        className="relative flex-1 bg-border transition-colors group-hover/scrollbar:bg-muted-foreground active:bg-signal data-scrolling:bg-signal"
      />
    </ScrollAreaPrimitive.Scrollbar>
  )
}

export { ScrollArea, ScrollBar }
